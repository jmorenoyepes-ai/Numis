import { createClient } from '@supabase/supabase-js';
import { serverEnv } from '@/lib/env';
import { supabaseAdmin } from '@/lib/supabase';
import type { QrBackend, QrDeps, QrLinkRow } from './qr';

const COLUMNS =
  'id, token_hash, browser_hash, code, browser_label, status, user_id, expires_at, scanned_at, decided_at';

/** QR links against Supabase (migration 20261219100000). Service role; only the API uses it. */
export const supabaseQrBackend: QrBackend = {
  async insertLink(row) {
    const { error } = await supabaseAdmin().from('qr_links').insert(row);
    if (error) throw error;
  },
  async findById(id) {
    const { data, error } = await supabaseAdmin()
      .from('qr_links')
      .select(COLUMNS)
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    return data as QrLinkRow | null;
  },
  async findByTokenHash(tokenHash) {
    const { data, error } = await supabaseAdmin()
      .from('qr_links')
      .select(COLUMNS)
      .eq('token_hash', tokenHash)
      .maybeSingle();
    if (error) throw error;
    return data as QrLinkRow | null;
  },
  async findPendingByCode(code, nowIso) {
    const { data, error } = await supabaseAdmin()
      .from('qr_links')
      .select(COLUMNS)
      .eq('code', code)
      .eq('status', 'pending')
      .gt('expires_at', nowIso)
      .order('expires_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    return data as QrLinkRow | null;
  },
  async updateIf(id, from, patch) {
    const { data, error } = await supabaseAdmin()
      .from('qr_links')
      .update(patch)
      .eq('id', id)
      .eq('status', from)
      .select('id');
    if (error) throw error;
    return (data ?? []).length === 1;
  },
  async createSession(userId) {
    // A one-time magic link made on the server (no email is sent) and redeemed right away.
    const admin = supabaseAdmin();
    const { data: user, error: userError } = await admin.auth.admin.getUserById(userId);
    if (userError || !user.user?.email) throw userError ?? new Error('El usuario no tiene correo');
    const { data: link, error: linkError } = await admin.auth.admin.generateLink({
      type: 'magiclink',
      email: user.user.email,
    });
    if (linkError) throw linkError;
    const env = serverEnv();
    const client = createClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await client.auth.verifyOtp({
      type: 'magiclink',
      token_hash: link.properties.hashed_token,
    });
    if (error || !data.session) throw error ?? new Error('No se pudo crear la sesión');
    const { access_token, refresh_token, expires_at } = data.session;
    return { access_token, refresh_token, expires_at: expires_at ?? 0 };
  },
};

export const qrDeps = (): QrDeps => ({ backend: supabaseQrBackend });
