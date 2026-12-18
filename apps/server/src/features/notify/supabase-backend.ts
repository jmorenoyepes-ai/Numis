import { supabaseAdmin } from '@/lib/supabase';
import type { NotifyBackend, RecurringRuleRow } from './notify';

const toMap = (rows: { id: string; name?: string; label?: string }[] | null) =>
  new Map((rows ?? []).map((r) => [r.id, r.name ?? r.label ?? '']));

/** Email notices against Supabase (migration 20261218120000). Service role, always filtered by user. */
export const supabaseNotifyBackend: NotifyBackend = {
  async emailOf(userId) {
    const { data, error } = await supabaseAdmin().auth.admin.getUserById(userId);
    if (error) throw error;
    return data.user?.email ?? null;
  },
  async wantsEmail(userId) {
    const { data, error } = await supabaseAdmin().from('profiles').select('prefs').eq('id', userId).maybeSingle();
    if (error) throw error;
    const notifications = (data?.prefs as { notifications?: Record<string, unknown> } | null)?.notifications;
    return notifications?.email !== false;
  },
  async claim(userId, kind, ref) {
    const { data, error } = await supabaseAdmin()
      .from('email_events')
      .upsert({ user_id: userId, kind, ref }, { onConflict: 'user_id,kind,ref', ignoreDuplicates: true })
      .select('ref');
    if (error) throw error;
    return (data ?? []).length > 0;
  },
  async names(userId) {
    const db = supabaseAdmin();
    const [categories, pockets, rules] = await Promise.all([
      db.from('categories').select('id, name').eq('user_id', userId),
      db.from('pockets').select('id, name').eq('user_id', userId),
      db.from('recurring_rules').select('id, label').eq('user_id', userId),
    ]);
    for (const r of [categories, pockets, rules]) if (r.error) throw r.error;
    return { categories: toMap(categories.data), pockets: toMap(pockets.data), rules: toMap(rules.data) };
  },
  async activeRecurringRules() {
    const { data, error } = await supabaseAdmin()
      .from('recurring_rules')
      .select('id, user_id, label, type, amount, frequency, anchor_date, end_date, paused_at, deleted_at')
      .is('deleted_at', null)
      .is('paused_at', null);
    if (error) throw error;
    return (data ?? []) as RecurringRuleRow[];
  },
};
