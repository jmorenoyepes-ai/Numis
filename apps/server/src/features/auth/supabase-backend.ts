import { createClient } from '@supabase/supabase-js';
import { profileSchema, type Profile } from '@numis/shared';
import { serverEnv } from '@/lib/env';
import { supabaseAdmin } from '@/lib/supabase';
import type { AuthBackend } from './backend';

const toProfile = (row: unknown): Profile => profileSchema.parse(row);

/** Client with the publishable key, used only to sign in and request recovery emails. */
function publicClient() {
  const env = serverEnv();
  return createClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export const supabaseAuthBackend: AuthBackend = {
  async findProfileByUsername(username) {
    const { data, error } = await supabaseAdmin()
      .from('profiles')
      .select('*')
      .eq('username', username)
      .maybeSingle();
    if (error) throw error;
    return data ? toProfile(data) : null;
  },

  async getProfile(userId) {
    const { data, error } = await supabaseAdmin()
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();
    if (error) throw error;
    return data ? toProfile(data) : null;
  },

  async getEmail(userId) {
    const { data, error } = await supabaseAdmin().auth.admin.getUserById(userId);
    if (error) return null;
    return data.user.email ?? null;
  },

  async createUser(email, password, consent) {
    const { data, error } = await supabaseAdmin().auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      // app_metadata only changes with the secret key: the person cannot rewrite their consent.
      app_metadata: { privacy_policy: consent },
    });
    if (error) {
      if (error.code === 'email_exists' || error.status === 422) return 'EMAIL_TAKEN';
      throw error;
    }
    return { id: data.user.id };
  },

  async deleteUser(userId) {
    const { error } = await supabaseAdmin().auth.admin.deleteUser(userId);
    if (error) console.error('[auth] no se pudo borrar el usuario a medio crear', userId, error);
  },

  async deleteAccount(userId) {
    const { error } = await supabaseAdmin().auth.admin.deleteUser(userId);
    if (error) throw error;
  },

  async updatePassword(userId, newPassword) {
    const { error } = await supabaseAdmin().auth.admin.updateUserById(userId, {
      password: newPassword,
    });
    if (error) throw error;
  },

  async insertProfile(profile) {
    const { data, error } = await supabaseAdmin()
      .from('profiles')
      .insert(profile)
      .select('*')
      .single();
    if (error) {
      if (error.code === '23505') return 'USERNAME_TAKEN';
      throw error;
    }
    return toProfile(data);
  },

  async signIn(email, password) {
    const { data, error } = await publicClient().auth.signInWithPassword({ email, password });
    if (error || !data.session) return null;
    const { access_token, refresh_token, expires_at } = data.session;
    return {
      userId: data.user.id,
      session: { access_token, refresh_token, expires_at: expires_at ?? 0 },
    };
  },

  async sendPasswordRecovery(email) {
    const { error } = await publicClient().auth.resetPasswordForEmail(email);
    if (error) throw error;
  },

  async refreshSession(refreshToken) {
    const { data, error } = await publicClient().auth.refreshSession({ refresh_token: refreshToken });
    if (error || !data.session || !data.user) return null;
    const { access_token, refresh_token, expires_at } = data.session;
    return { userId: data.user.id, session: { access_token, refresh_token, expires_at: expires_at ?? 0 } };
  },
};
