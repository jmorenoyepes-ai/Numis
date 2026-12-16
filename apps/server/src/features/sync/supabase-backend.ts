import { pushResultSchema, syncChangeSchema } from '@numis/shared';
import { z } from 'zod';
import { supabaseAdmin } from '@/lib/supabase';
import type { SyncBackend } from './sync';

/** Calls the SQL functions of migration 20261216100000 (only the server key may). */
export const supabaseSyncBackend: SyncBackend = {
  async push(userId, changes) {
    const { data, error } = await supabaseAdmin().rpc('sync_push', { p_user: userId, p_changes: changes });
    if (error) throw error;
    return z.array(pushResultSchema).parse(data);
  },
  async pull(userId, cursor, limit) {
    const { data, error } = await supabaseAdmin().rpc('sync_pull', { p_user: userId, p_cursor: cursor, p_limit: limit });
    if (error) throw error;
    return z.array(syncChangeSchema).parse(data);
  },
};
