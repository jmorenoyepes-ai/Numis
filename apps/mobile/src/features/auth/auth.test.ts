import { newId, PRIVACY_POLICY_VERSION, type AuthResponse } from '@numis/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Db } from '@/db/database';
import { createTestDb } from '@/db/testing/node-sqlite';
import { ApiError, apiRequest, type ApiRequest } from '@/lib/api';
import { deviceSettingsRepo } from '@/repos/deviceSettings';
import { pocketsRepo } from '@/repos';
import {
  changePassword,
  currentUser,
  deleteAccount,
  isUsernameAvailable,
  pendingChanges,
  signIn,
  signOut,
  signUp,
  type AuthDeps,
} from './auth';

const userId = newId();
const response: AuthResponse = {
  session: { access_token: 'a', refresh_token: 'r', expires_at: 1 },
  profile: {
    id: userId,
    username: 'caro.92',
    display_name: 'Caro',
    avatar_color: '#B5562F',
    prefs: {},
    created_at: '2026-12-15T20:00:00.000Z',
    updated_at: '2026-12-15T20:00:00.000Z',
    server_version: 7,
  },
};

let db: Db;
let deps: AuthDeps & {
  stored: unknown[];
  calls: { path: string; request?: ApiRequest<unknown> }[];
};

beforeEach(async () => {
  db = await createTestDb();
  const stored: unknown[] = [];
  const calls: { path: string; request?: ApiRequest<unknown> }[] = [];
  deps = {
    db,
    stored,
    calls,
    api: async <T>(path: string, request?: ApiRequest<T>) => {
      calls.push({ path, request: request as ApiRequest<unknown> });
      if (path.startsWith('/auth/username-available')) return { available: true } as T;
      return (request?.schema ? request.schema.parse(response) : undefined) as T;
    },
    storeSession: async (s) => void stored.push(s),
    clearSession: async () => void stored.splice(0),
    accessToken: async () => (stored.length > 0 ? 'token-a' : null),
  };
});

describe('account flows (HU-01, HU-02, RF-AUTH-06)', () => {
  it('signing up stores the session, saves the profile and remembers the user offline', async () => {
    const profile = await signUp(deps, {
      email: 'caro@correo.co',
      username: 'caro.92',
      password: 'clave1234',
      displayName: 'Caro',
      acceptedPolicyVersion: PRIVACY_POLICY_VERSION,
    });
    expect(deps.calls[0]?.path).toBe('/auth/signup');
    expect(deps.stored).toEqual([response.session]);
    expect(profile).toMatchObject({ username: 'caro.92', sync_status: 'synced' });
    // Next day, without internet: no API call needed to know who is signed in.
    expect(currentUser(db)?.id).toBe(userId);
  });

  it('signing in works the same and updates a profile already on the phone', async () => {
    await signIn(deps, { identifier: 'caro.92', password: 'clave1234' });
    response.profile.display_name = 'Carolina';
    const profile = await signIn(deps, { identifier: 'caro.92', password: 'clave1234' });
    expect(profile.display_name).toBe('Carolina');
  });

  it('nothing is saved if the API fails', async () => {
    deps.api = async () => {
      throw new ApiError('INVALID_CREDENTIALS', 'Correo, usuario o contraseña incorrectos', 401);
    };
    await expect(signIn(deps, { identifier: 'x', password: 'y' })).rejects.toMatchObject({
      code: 'INVALID_CREDENTIALS',
    });
    expect(currentUser(db)).toBeNull();
    expect(deps.stored).toHaveLength(0);
  });

  it('signing out forgets the user and the lock choice', async () => {
    await signIn(deps, { identifier: 'caro.92', password: 'clave1234' });
    deviceSettingsRepo.setLockMode(db, 'device');
    await signOut(deps);
    expect(currentUser(db)).toBeNull();
    expect(deviceSettingsRepo.lockMode(db)).toBeNull();
    expect(deps.stored).toHaveLength(0);
  });

  it('escapes the username in the availability query', async () => {
    await isUsernameAvailable(deps, 'a&b');
    expect(deps.calls[0]?.path).toBe('/auth/username-available?u=a%26b');
  });
});

describe('device settings', () => {
  it('defaults the relock time to 1 minute and ignores unknown values', () => {
    expect(deviceSettingsRepo.relockAfter(db)).toBe(60);
    deviceSettingsRepo.setRelockAfter(db, 300);
    expect(deviceSettingsRepo.relockAfter(db)).toBe(300);
  });
});

describe('apiRequest', () => {
  const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

  it('sends JSON with the bearer token and validates the answer', async () => {
    const fetchFn = vi.fn(async () => json(200, { available: false }));
    const { usernameAvailableResponseSchema } = await import('@numis/shared');
    const res = await apiRequest(
      'http://api',
      '/auth/x',
      { method: 'POST', body: { a: 1 }, token: 't', schema: usernameAvailableResponseSchema },
      fetchFn,
    );
    expect(res).toEqual({ available: false });
    expect(fetchFn).toHaveBeenCalledWith('http://api/api/v1/auth/x', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer t' },
      body: '{"a":1}',
    });
  });

  it('turns the standard error body into an ApiError', async () => {
    const fetchFn = async () =>
      json(409, { error: { code: 'USERNAME_TAKEN', message: 'Ese usuario ya está pedido' } });
    await expect(
      apiRequest('http://api', '/auth/signup', { method: 'POST', body: {} }, fetchFn),
    ).rejects.toMatchObject({
      code: 'USERNAME_TAKEN',
      status: 409,
      message: 'Ese usuario ya está pedido',
    });
  });

  it('reports NETWORK when there is no answer, and INTERNAL for unknown errors', async () => {
    await expect(
      apiRequest('http://api', '/x', {}, async () => {
        throw new TypeError('Network request failed');
      }),
    ).rejects.toMatchObject({ code: 'NETWORK' });
    await expect(
      apiRequest('http://api', '/x', {}, async () => new Response('oops', { status: 502 })),
    ).rejects.toMatchObject({
      code: 'INTERNAL',
    });
  });

  it('accepts empty answers like 202', async () => {
    await expect(
      apiRequest(
        'http://api',
        '/auth/recover',
        { method: 'POST', body: {} },
        async () => new Response(null, { status: 202 }),
      ),
    ).resolves.toBeUndefined();
  });
});

describe('HU-23 · cerrar sesión con seguridad (RF-AUTH-08)', () => {
  const ctx = () => ({ db, userId });

  it('counts the changes not uploaded yet', async () => {
    await signIn(deps, { identifier: 'caro.92', password: 'clave1234' });
    expect(pendingChanges(db)).toBe(0);
    pocketsRepo.create(ctx(), {
      name: 'Nequi',
      kind: 'digital_wallet',
      icon: 'Wallet',
      color: '#396354',
    });
    expect(pendingChanges(db)).toBe(1);
  });

  it('erases the account data from the phone, keeping this phone id', async () => {
    await signIn(deps, { identifier: 'caro.92', password: 'clave1234' });
    pocketsRepo.create(ctx(), {
      name: 'Nequi',
      kind: 'digital_wallet',
      icon: 'Wallet',
      color: '#396354',
    });
    const phoneId = deviceSettingsRepo.deviceId(db);
    await signOut(deps);
    expect(pocketsRepo.list(ctx(), { includeArchived: true })).toHaveLength(0);
    expect(pendingChanges(db)).toBe(0);
    expect(deviceSettingsRepo.deviceId(db)).toBe(phoneId);
  });

  it('signing in with another account never mixes in the previous one', async () => {
    await signIn(deps, { identifier: 'caro.92', password: 'clave1234' });
    pocketsRepo.create(ctx(), {
      name: 'Nequi',
      kind: 'digital_wallet',
      icon: 'Wallet',
      color: '#396354',
    });
    const other = newId();
    const original = response.profile;
    response.profile = { ...original, id: other, username: 'otra.persona' };
    try {
      await signIn(deps, { identifier: 'otra.persona', password: 'clave1234' });
    } finally {
      response.profile = original;
    }
    expect(currentUser(db)?.id).toBe(other);
    expect(pocketsRepo.list({ db, userId }, { includeArchived: true })).toHaveLength(0);
  });
});

describe('onboarding only for new accounts (docs/06 › Primer inicio de sesión)', () => {
  it('signing up asks for onboarding; signing in on another phone does not', async () => {
    await signUp(deps, {
      email: 'caro@correo.co',
      username: 'caro.92',
      password: 'clave1234',
      displayName: 'Caro',
      acceptedPolicyVersion: PRIVACY_POLICY_VERSION,
    });
    expect(deviceSettingsRepo.needsOnboarding(db)).toBe(true);
    const other = await createTestDb();
    await signIn({ ...deps, db: other }, { identifier: 'caro.92', password: 'clave1234' });
    expect(deviceSettingsRepo.needsOnboarding(other)).toBe(false);
    await signOut(deps);
    expect(deviceSettingsRepo.needsOnboarding(db)).toBe(false);
  });
});

describe('account settings (HU-61, HU-62)', () => {
  it('changes the password with the session token and keeps the user signed in', async () => {
    await signIn(deps, { identifier: 'caro.92', password: 'clave1234' });
    await changePassword(deps, { currentPassword: 'clave1234', newPassword: 'nueva5678' });
    const call = deps.calls.at(-1);
    expect(call?.path).toBe('/me/password');
    expect(call?.request).toMatchObject({
      method: 'POST',
      token: 'token-a',
      body: { currentPassword: 'clave1234', newPassword: 'nueva5678' },
    });
    expect(currentUser(db)?.id).toBe(userId);
  });

  it('checks the new password on the phone before calling the API', async () => {
    await signIn(deps, { identifier: 'caro.92', password: 'clave1234' });
    const before = deps.calls.length;
    await expect(
      changePassword(deps, { currentPassword: 'clave1234', newPassword: 'corta' }),
    ).rejects.toThrow();
    expect(deps.calls).toHaveLength(before);
  });

  it('asks to sign in again when there is no session token', async () => {
    await expect(
      changePassword(deps, { currentPassword: 'clave1234', newPassword: 'nueva5678' }),
    ).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
    });
  });

  it('deleting the account calls DELETE /me and then erases this phone, like signing out', async () => {
    await signIn(deps, { identifier: 'caro.92', password: 'clave1234' });
    await deleteAccount(deps, 'caro.92');
    expect(deps.calls.at(-1)).toMatchObject({
      path: '/me',
      request: { method: 'DELETE', token: 'token-a', body: { confirmUsername: 'caro.92' } },
    });
    expect(currentUser(db)).toBeNull();
    expect(deps.stored).toEqual([]);
  });

  it('keeps everything on the phone when the server refuses the deletion', async () => {
    await signIn(deps, { identifier: 'caro.92', password: 'clave1234' });
    deps.api = async () => {
      throw new ApiError('VALIDATION_ERROR', 'El usuario no coincide', 400);
    };
    await expect(deleteAccount(deps, 'otra')).rejects.toThrow('El usuario no coincide');
    expect(currentUser(db)?.id).toBe(userId);
  });
});
