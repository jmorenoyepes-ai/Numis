import { newId, type PushResult } from '@numis/shared';
import { describe, expect, it } from 'vitest';
import type { MailMessage, Mailer } from '@/lib/mailer';
import { mailerFromEnv } from '@/lib/mailer';
import {
  movementNotices,
  notifyMovements,
  rulesDueOn,
  sendRecurringReminders,
  tomorrowInBogota,
  type NotifyBackend,
  type RecurringRuleRow,
} from './notify';
import { layout } from './templates';

const userId = newId();
const pocketId = newId();
const salario = newId();
const ruleId = newId();
const now = new Date('2026-12-18T15:00:00.000Z');

const tx = (row: Record<string, unknown>) => ({
  table: 'transactions' as const,
  row: {
    id: newId(),
    user_id: userId,
    type: 'expense',
    amount: 20_000,
    pocket_id: pocketId,
    to_pocket_id: null,
    category_id: null,
    goal_id: null,
    note: null,
    occurred_at: '2026-12-18T14:00:00.000Z',
    source: 'manual',
    recurring_rule_id: null,
    created_at: '2026-12-18T14:00:00.000Z',
    updated_at: '2026-12-18T14:00:00.000Z',
    deleted_at: null,
    ...row,
  },
});
const accepted = (changes: { row: { id: string } }[]): PushResult[] => changes.map((c) => ({ id: c.row.id, status: 'accepted', serverVersion: 1 }));

function fakes({ wants = true, configured = true } = {}) {
  const sent: MailMessage[] = [];
  const claimed = new Set<string>();
  const rules: RecurringRuleRow[] = [];
  const backend: NotifyBackend = {
    emailOf: async () => 'caro@example.com',
    wantsEmail: async () => wants,
    claim: async (u, kind, ref) => {
      const key = `${u}:${kind}:${ref}`;
      if (claimed.has(key)) return false;
      claimed.add(key);
      return true;
    },
    names: async () => ({
      categories: new Map([[salario, 'Salario']]),
      pockets: new Map([[pocketId, 'Nequi']]),
      rules: new Map([[ruleId, 'Netflix']]),
    }),
    activeRecurringRules: async () => rules,
  };
  const mailer: Mailer = { configured, send: async (m) => void sent.push(m) };
  return { backend, mailer, sent, rules };
}

describe('avisos por correo (HU-91)', () => {
  it('solo ingresos y recurrentes nuevos y aceptados, de los últimos 2 días', () => {
    const changes = [
      tx({ type: 'income', amount: 1_000_000, category_id: salario }),
      tx({ type: 'expense', amount: 26_900, recurring_rule_id: ruleId }),
      tx({ type: 'income', amount: 5_000, recurring_rule_id: ruleId }),
      tx({ type: 'expense', amount: 3_000 }), // gasto normal: no
      tx({ type: 'income', amount: 9_000, deleted_at: '2026-12-18T14:00:00.000Z' }), // borrado: no
      tx({ type: 'income', amount: 7_000, occurred_at: '2026-11-01T14:00:00.000Z' }), // viejo: no
    ];
    const rejected = tx({ type: 'income', amount: 1 });
    const results = [...accepted(changes), { id: rejected.row.id, status: 'invalid' as const, reason: 'x' }];
    const notices = movementNotices({ deviceId: newId(), changes: [...changes, rejected] }, results, now);
    expect(notices.map((n) => [n.kind, n.amount])).toEqual([
      ['income', 1_000_000],
      ['recurring_expense', 26_900],
      ['recurring_income', 5_000],
    ]);
    expect(movementNotices('basura', [], now)).toEqual([]);
  });

  it('manda un correo por aviso, una sola vez aunque el push se repita', async () => {
    const { backend, mailer, sent } = fakes();
    const changes = [tx({ type: 'income', amount: 1_000_000, category_id: salario, note: 'Quincena <b>' }), tx({ type: 'expense', amount: 26_900, recurring_rule_id: ruleId })];
    const notices = movementNotices({ deviceId: newId(), changes }, accepted(changes), now);
    expect(await notifyMovements(userId, notices, backend, mailer)).toBe(2);
    expect(await notifyMovements(userId, notices, backend, mailer)).toBe(0);
    expect(sent.map((m) => [m.to, m.subject])).toEqual([
      ['caro@example.com', 'Registraste un ingreso'],
      ['caro@example.com', 'Se registró un pago recurrente'],
    ]);
    expect(sent[0]?.text).toContain('Entraron +$ 1.000.000 de Salario a Nequi.');
    expect(sent[0]?.html).toContain('Quincena &lt;b&gt;');
    expect(sent[1]?.text).toContain('«Netflix» por −$ 26.900 desde Nequi');
  });

  it('nada si el usuario los apagó, si no hay SMTP o si falla el envío', async () => {
    const changes = [tx({ type: 'income', amount: 1_000 })];
    const notices = movementNotices({ deviceId: newId(), changes }, accepted(changes), now);
    const off = fakes({ wants: false });
    expect(await notifyMovements(userId, notices, off.backend, off.mailer)).toBe(0);
    const noSmtp = fakes({ configured: false });
    expect(await notifyMovements(userId, notices, noSmtp.backend, noSmtp.mailer)).toBe(0);
    const broken = fakes();
    broken.mailer.send = async () => {
      throw new Error('SMTP caído');
    };
    await expect(notifyMovements(userId, notices, broken.backend, broken.mailer)).resolves.toBe(0);
  });
});

describe('recordatorio del día antes (RF-MAIL-02)', () => {
  const rule = (row: Partial<RecurringRuleRow>): RecurringRuleRow => ({
    id: newId(),
    user_id: userId,
    label: 'Netflix',
    type: 'expense',
    amount: 26_900,
    frequency: 'monthly',
    anchor_date: '2026-11-19',
    end_date: null,
    paused_at: null,
    deleted_at: null,
    ...row,
  });

  it('mañana en Colombia, aunque en UTC ya sea otro día', () => {
    expect(tomorrowInBogota(new Date('2026-12-18T13:00:00.000Z'))).toBe('2026-12-19');
    expect(tomorrowInBogota(new Date('2026-12-19T03:00:00.000Z'))).toBe('2026-12-19');
  });

  it('avisa una vez por regla y día; no las pausadas ni las de otro día', async () => {
    const { backend, mailer, sent, rules } = fakes();
    rules.push(rule({}), rule({ label: 'Arriendo', anchor_date: '2026-12-01' }), rule({ label: 'Gym', paused_at: now.toISOString() }), rule({ label: 'Sueldo', type: 'income', amount: 2_000_000, frequency: 'biweekly', anchor_date: '2026-12-05' }));
    expect(rulesDueOn(rules, '2026-12-19').map((r) => r.label)).toEqual(['Netflix', 'Sueldo']);
    expect(await sendRecurringReminders(backend, mailer, new Date('2026-12-18T13:00:00.000Z'))).toBe(1);
    expect(await sendRecurringReminders(backend, mailer, new Date('2026-12-18T13:05:00.000Z'))).toBe(0);
    expect(sent[0]?.subject).toBe('Mañana tienes 2 recurrentes');
    expect(sent[0]?.text).toContain('• Se paga «Netflix»: −$ 26.900');
    expect(sent[0]?.text).toContain('• Te llega «Sueldo»: +$ 2.000.000');
  });
});

describe('correo', () => {
  it('sin variables SMTP no se configura ni envía', async () => {
    const m = mailerFromEnv({});
    expect(m.configured).toBe(false);
    await expect(m.send(layout({ to: 'a@b.co', subject: 's', title: 't', lines: [] }))).resolves.toBeUndefined();
    expect(mailerFromEnv({ SMTP_HOST: 'smtp.gmail.com', SMTP_USER: 'numis@gmail.com', SMTP_PASS: 'x' }).configured).toBe(true);
  });
});
