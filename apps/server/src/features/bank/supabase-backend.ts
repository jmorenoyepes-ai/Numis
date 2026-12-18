import { serverEnv } from '@/lib/env';
import { mailer } from '@/lib/mailer';
import { supabaseAdmin } from '@/lib/supabase';
import type { BankBackend, BankDeps, BankLinkRow } from './bank';

/** Bank links against Supabase (migration 20261218120000). Service role, always filtered by user. */
export const supabaseBankBackend: BankBackend = {
  async findPocket(userId, pocketId) {
    const { data, error } = await supabaseAdmin()
      .from('pockets')
      .select('id, kind')
      .eq('user_id', userId)
      .eq('id', pocketId)
      .is('deleted_at', null)
      .maybeSingle();
    if (error) throw error;
    return data;
  },
  async emailOf(userId) {
    const { data, error } = await supabaseAdmin().auth.admin.getUserById(userId);
    if (error) throw error;
    return data.user?.email ?? null;
  },
  async insertLink(row) {
    const { error } = await supabaseAdmin().from('bank_link_codes').insert(row);
    if (error) throw error;
  },
  async findLink(userId, linkId) {
    const { data, error } = await supabaseAdmin()
      .from('bank_link_codes')
      .select('id, user_id, pocket_id, bank_name, account_mask, code_hash, attempts, expires_at, verified_at')
      .eq('user_id', userId)
      .eq('id', linkId)
      .maybeSingle();
    if (error) throw error;
    return data as BankLinkRow | null;
  },
  async updateLink(linkId, patch) {
    const { error } = await supabaseAdmin().from('bank_link_codes').update(patch).eq('id', linkId);
    if (error) throw error;
  },
  async markPocketLinked(userId, pocketId, patch) {
    // updated_at moves forward so the phone's copy loses to this one ("newest wins").
    const { error } = await supabaseAdmin()
      .from('pockets')
      .update({ ...patch, updated_at: patch.linked_at })
      .eq('user_id', userId)
      .eq('id', pocketId);
    if (error) throw error;
  },
};

export function bankDeps(): BankDeps {
  return {
    backend: supabaseBankBackend,
    mailer: mailer(),
    secret: serverEnv().SUPABASE_SECRET_KEY,
    devLog: process.env.NODE_ENV === 'production' ? undefined : (message) => console.info(message),
  };
}
