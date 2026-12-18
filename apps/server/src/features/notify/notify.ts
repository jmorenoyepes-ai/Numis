import { formatCOP, pushRequestSchema, toCalendarDate, nextOccurrence, type PushResult, type RecurringFrequency } from '@numis/shared';
import type { Mailer } from '@/lib/mailer';
import { layout } from './templates';

/*
 * Email notices (HU-91, RF-MAIL-01..03). The phone writes offline and syncs later, so the
 * server is the one that sees a new income or a recurring charge arrive (sync push or the
 * web) and emails the user. Every notice is "claimed" once in `email_events`: a retried push,
 * an edit or a second phone never sends it twice.
 */

/** Movements older than this are not emailed (a new phone pulls and pushes old history). */
export const MAX_NOTICE_AGE_MS = 2 * 24 * 60 * 60 * 1000;

export type MovementNoticeKind = 'income' | 'recurring_income' | 'recurring_expense';

export interface MovementNotice {
  kind: MovementNoticeKind;
  transactionId: string;
  amount: number;
  occurredAt: string;
  categoryId: string | null;
  pocketId: string;
  ruleId: string | null;
  note: string | null;
}

export interface RecurringRuleRow {
  id: string;
  user_id: string;
  label: string;
  type: 'income' | 'expense';
  amount: number;
  frequency: RecurringFrequency;
  anchor_date: string;
  end_date: string | null;
  paused_at: string | null;
  deleted_at: string | null;
}

export interface NotifyBackend {
  /** The account email (Supabase Auth), or null. */
  emailOf(userId: string): Promise<string | null>;
  /** `profiles.prefs.notifications.email` is not false. */
  wantsEmail(userId: string): Promise<boolean>;
  /** Records the notice; false if it was already sent (unique user + kind + ref). */
  claim(userId: string, kind: string, ref: string): Promise<boolean>;
  /** Names to write the email: categories, pockets and recurring rules of the user. */
  names(userId: string): Promise<{ categories: Map<string, string>; pockets: Map<string, string>; rules: Map<string, string> }>;
  /** Active recurring rules of every user (for the daily reminder). */
  activeRecurringRules(): Promise<RecurringRuleRow[]>;
}

/** Which accepted changes of a push deserve an email. Pure. */
export function movementNotices(body: unknown, results: readonly PushResult[], now: Date): MovementNotice[] {
  const parsed = pushRequestSchema.safeParse(body);
  if (!parsed.success) return [];
  const accepted = new Set(results.filter((r) => r.status === 'accepted').map((r) => r.id));
  const notices: MovementNotice[] = [];
  for (const { table, row } of parsed.data.changes) {
    if (table !== 'transactions' || !accepted.has(row.id)) continue;
    const tx = row as Record<string, unknown>;
    if (tx.deleted_at !== null || (tx.type !== 'income' && tx.type !== 'expense')) continue;
    const ruleId = typeof tx.recurring_rule_id === 'string' ? tx.recurring_rule_id : null;
    if (tx.type === 'expense' && ruleId === null) continue;
    const at = new Date(String(tx.occurred_at)).getTime();
    if (Number.isNaN(at) || now.getTime() - at > MAX_NOTICE_AGE_MS || at - now.getTime() > MAX_NOTICE_AGE_MS) continue;
    notices.push({
      kind: ruleId === null ? 'income' : tx.type === 'income' ? 'recurring_income' : 'recurring_expense',
      transactionId: String(tx.id),
      amount: Number(tx.amount),
      occurredAt: String(tx.occurred_at),
      categoryId: typeof tx.category_id === 'string' ? tx.category_id : null,
      pocketId: String(tx.pocket_id),
      ruleId,
      note: typeof tx.note === 'string' && tx.note ? tx.note : null,
    });
  }
  return notices;
}

const SUBJECT: Record<MovementNoticeKind, string> = {
  income: 'Registraste un ingreso',
  recurring_income: 'Llegó un ingreso recurrente',
  recurring_expense: 'Se registró un pago recurrente',
};

/** Sends the emails of a push. Never throws: an email problem must not break the sync. */
export async function notifyMovements(
  userId: string,
  notices: readonly MovementNotice[],
  backend: NotifyBackend,
  mailer: Mailer,
): Promise<number> {
  if (notices.length === 0) return 0;
  try {
    if (!mailer.configured || !(await backend.wantsEmail(userId))) return 0;
    const to = await backend.emailOf(userId);
    if (!to) return 0;
    const names = await backend.names(userId);
    let sent = 0;
    for (const n of notices) {
      if (!(await backend.claim(userId, n.kind, n.transactionId))) continue;
      const category = n.categoryId ? names.categories.get(n.categoryId) : undefined;
      const pocket = names.pockets.get(n.pocketId) ?? 'tu bolsillo';
      const rule = n.ruleId ? names.rules.get(n.ruleId) : undefined;
      const amount = formatCOP(n.amount, n.kind === 'recurring_expense' ? 'minus' : 'plus');
      const lines =
        n.kind === 'income'
          ? [`Entraron ${amount}${category ? ` de ${category}` : ''} a ${pocket}.`]
          : n.kind === 'recurring_income'
            ? [`Se registró tu ingreso recurrente${rule ? ` «${rule}»` : ''} por ${amount} en ${pocket}.`]
            : [`Se registró el pago recurrente${rule ? ` «${rule}»` : ''} por ${amount} desde ${pocket}.`];
      if (n.note) lines.push(`Nota: ${n.note}`);
      lines.push('Si no fuiste tú, revisa tus movimientos en Numis.');
      await mailer.send(layout({ to, subject: SUBJECT[n.kind], title: SUBJECT[n.kind], highlight: amount, lines }));
      sent += 1;
    }
    return sent;
  } catch (error) {
    console.error('[correo] no se pudieron enviar los avisos', error);
    return 0;
  }
}

/** "Tomorrow" in Colombia (UTC−5, no daylight saving), as YYYY-MM-DD. */
export function tomorrowInBogota(now: Date): string {
  const bogota = new Date(now.getTime() - 5 * 60 * 60 * 1000);
  return new Date(Date.UTC(bogota.getUTCFullYear(), bogota.getUTCMonth(), bogota.getUTCDate() + 1)).toISOString().slice(0, 10);
}

/** Rules with an occurrence on `date` (YYYY-MM-DD). Pure. */
export function rulesDueOn(rules: readonly RecurringRuleRow[], date: string): RecurringRuleRow[] {
  const day = new Date(`${date}T12:00:00`);
  return rules.filter(
    (r) =>
      r.deleted_at === null &&
      r.paused_at === null &&
      nextOccurrence({ frequency: r.frequency, anchorDate: r.anchor_date, endDate: r.end_date }, day) === toCalendarDate(day),
  );
}

/** RF-MAIL-02: the day before a recurring charge or payment. Run once a day by the cron. */
export async function sendRecurringReminders(backend: NotifyBackend, mailer: Mailer, now: Date): Promise<number> {
  if (!mailer.configured) return 0;
  const date = tomorrowInBogota(now);
  const due = rulesDueOn(await backend.activeRecurringRules(), date);
  const byUser = new Map<string, RecurringRuleRow[]>();
  for (const r of due) byUser.set(r.user_id, [...(byUser.get(r.user_id) ?? []), r]);
  let sent = 0;
  for (const [userId, rules] of byUser) {
    try {
      if (!(await backend.wantsEmail(userId))) continue;
      const to = await backend.emailOf(userId);
      if (!to) continue;
      const fresh: RecurringRuleRow[] = [];
      for (const r of rules) if (await backend.claim(userId, 'recurring_due', `${r.id}:${date}`)) fresh.push(r);
      if (fresh.length === 0) continue;
      const lines = fresh.map((r) =>
        r.type === 'income' ? `• Te llega «${r.label}»: ${formatCOP(r.amount, 'plus')}` : `• Se paga «${r.label}»: ${formatCOP(r.amount, 'minus')}`,
      );
      lines.push('Numis lo registra solo ese día. Si ya no aplica, puedes pausarlo en Ajustes › Recurrentes.');
      const subject = fresh.length === 1 ? `Mañana: ${fresh[0]?.label ?? 'un recurrente'}` : `Mañana tienes ${fresh.length} recurrentes`;
      await mailer.send(layout({ to, subject, title: 'Recordatorio para mañana', lines }));
      sent += 1;
    } catch (error) {
      console.error('[correo] no se pudo enviar el recordatorio', error);
    }
  }
  return sent;
}
