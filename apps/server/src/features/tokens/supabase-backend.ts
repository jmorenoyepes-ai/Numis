import { supabaseAdmin } from '@/lib/supabase';
import type { TokenBackend, TokenRow } from './tokens';

/** personal_tokens (migration 20261218100000). Every query filters by user or by hash. */
export const supabaseTokenBackend: TokenBackend = {
  async insert(row) {
    const { error } = await supabaseAdmin().from('personal_tokens').insert(row);
    if (error) throw error;
  },
  async listActive(userId) {
    const { data, error } = await supabaseAdmin()
      .from('personal_tokens')
      .select('*')
      .eq('user_id', userId)
      .is('revoked_at', null)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []) as TokenRow[];
  },
  async findActiveByHash(hash) {
    const { data, error } = await supabaseAdmin()
      .from('personal_tokens')
      .select('*')
      .eq('token_hash', hash)
      .is('revoked_at', null)
      .maybeSingle();
    if (error) throw error;
    return (data as TokenRow | null) ?? null;
  },
  async revoke(userId, id, at) {
    const { data, error } = await supabaseAdmin()
      .from('personal_tokens')
      .update({ revoked_at: at })
      .eq('id', id)
      .eq('user_id', userId)
      .is('revoked_at', null)
      .select('id');
    if (error) throw error;
    return (data ?? []).length > 0;
  },
  async touch(id, at) {
    const { error } = await supabaseAdmin().from('personal_tokens').update({ last_used_at: at }).eq('id', id);
    if (error) throw error;
  },
};
