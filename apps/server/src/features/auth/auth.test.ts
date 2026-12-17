import {
  authResponseSchema,
  newId,
  PRIVACY_POLICY_VERSION,
  type PrivacyConsent,
  type Profile,
} from '@numis/shared';
import { ZodError } from 'zod';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiHttpError } from '@/lib/http';
import { createRateLimiter } from '@/lib/rate-limit';
import { changePassword, deleteAccount } from './account';
import { login, recover, signup, usernameAvailable } from './auth';
import type { AuthBackend } from './backend';

/** In-memory stand-in for Supabase Auth + the profiles table. */
function fakeBackend() {
  const users = new Map<string, { email: string; password: string; consent?: PrivacyConsent }>();
  const profiles = new Map<string, Profile>();
  const backend: AuthBackend = {
    findProfileByUsername: async (u) =>
      [...profiles.values()].find((p) => p.username === u) ?? null,
    getProfile: async (id) => profiles.get(id) ?? null,
    getEmail: async (id) => users.get(id)?.email ?? null,
    createUser: async (email, password, consent) => {
      if ([...users.values()].some((u) => u.email === email)) return 'EMAIL_TAKEN';
      const id = newId();
      users.set(id, { email, password, consent });
      return { id };
    },
    deleteUser: vi.fn(async (id: string) => {
      users.delete(id);
    }),
    insertProfile: async (p) => {
      if ([...profiles.values()].some((x) => x.username === p.username)) return 'USERNAME_TAKEN';
      const now = new Date().toISOString();
      const profile: Profile = {
        ...p,
        avatar_color: '#B5562F',
        prefs: {},
        created_at: now,
        updated_at: now,
        server_version: 1,
      };
      profiles.set(p.id, profile);
      return profile;
    },
    signIn: async (email, password) => {
      const entry = [...users.entries()].find(
        ([, u]) => u.email === email && u.password === password,
      );
      if (!entry) return null;
      return {
        userId: entry[0],
        session: { access_token: 'a', refresh_token: 'r', expires_at: 1 },
      };
    },
    sendPasswordRecovery: vi.fn(async () => undefined),
    refreshSession: async () => null,
    deleteAccount: vi.fn(async (id: string) => {
      users.delete(id);
      profiles.delete(id);
    }),
    updatePassword: async (id, password) => {
      const user = users.get(id);
      if (user) user.password = password;
    },
  };
  return { backend, users, profiles };
}

const caro = {
  email: 'caro@correo.co',
  username: 'caro.92',
  password: 'clave1234',
  displayName: 'Caro',
  acceptedPolicyVersion: PRIVACY_POLICY_VERSION,
};

async function expectApiError(promise: Promise<unknown>, status: number, code: string) {
  const error = await promise.catch((e: unknown) => e);
  expect(error).toBeInstanceOf(ApiHttpError);
  expect(error).toMatchObject({ status, code });
}

let fake: ReturnType<typeof fakeBackend>;
beforeEach(() => {
  fake = fakeBackend();
});

describe('signup (RF-AUTH-01..03)', () => {
  it('creates the user and profile and returns a session', async () => {
    const res = authResponseSchema.parse(await signup(caro, fake.backend));
    expect(res.profile.username).toBe('caro.92');
    expect(res.session.access_token).toBe('a');
    expect(fake.users.size).toBe(1);
  });

  it('records which privacy policy was accepted and when (RNF-18)', async () => {
    await signup(caro, fake.backend);
    const [user] = [...fake.users.values()];
    expect(user?.consent?.version).toBe(PRIVACY_POLICY_VERSION);
    expect(Number.isNaN(Date.parse(user?.consent?.accepted_at ?? ''))).toBe(false);
  });

  it('refuses a signup without the current policy', async () => {
    await expect(
      signup({ ...caro, acceptedPolicyVersion: undefined }, fake.backend),
    ).rejects.toThrow(ZodError);
    await expect(
      signup({ ...caro, acceptedPolicyVersion: '2020-01-01' }, fake.backend),
    ).rejects.toThrow(ZodError);
    expect(fake.users.size).toBe(0);
  });

  it('stores the username in lowercase', async () => {
    const res = await signup({ ...caro, username: 'Caro.92' }, fake.backend);
    expect(res.profile.username).toBe('caro.92');
  });

  it('rejects a taken username before creating anything', async () => {
    await signup(caro, fake.backend);
    await expectApiError(
      signup({ ...caro, email: 'otra@correo.co' }, fake.backend),
      409,
      'USERNAME_TAKEN',
    );
    expect(fake.users.size).toBe(1);
  });

  it('rejects a taken email', async () => {
    await signup(caro, fake.backend);
    await expectApiError(signup({ ...caro, username: 'otra' }, fake.backend), 409, 'EMAIL_TAKEN');
  });

  it('deletes the Auth user if the profile cannot be created', async () => {
    fake.backend.insertProfile = async () => 'USERNAME_TAKEN';
    await expectApiError(signup(caro, fake.backend), 409, 'USERNAME_TAKEN');
    expect(fake.backend.deleteUser).toHaveBeenCalledOnce();
    expect(fake.users.size).toBe(0);
  });

  it('deletes the Auth user if the profile insert crashes', async () => {
    fake.backend.insertProfile = async () => {
      throw new Error('db caída');
    };
    await expect(signup(caro, fake.backend)).rejects.toThrow('db caída');
    expect(fake.users.size).toBe(0);
  });

  it('validates the body with the shared schemas', async () => {
    await expect(signup({ ...caro, password: 'corta' }, fake.backend)).rejects.toThrow();
    await expect(signup({ ...caro, username: 'a b' }, fake.backend)).rejects.toThrow();
  });
});

describe('login (RF-AUTH-04)', () => {
  beforeEach(async () => {
    await signup(caro, fake.backend);
  });

  it('accepts the email or the username', async () => {
    expect(
      (await login({ identifier: caro.email, password: caro.password }, fake.backend)).profile
        .username,
    ).toBe('caro.92');
    expect(
      (await login({ identifier: 'CARO.92', password: caro.password }, fake.backend)).profile
        .username,
    ).toBe('caro.92');
  });

  it('answers the same error for a wrong password, unknown user or invalid username', async () => {
    await expectApiError(
      login({ identifier: caro.email, password: 'mala12345' }, fake.backend),
      401,
      'INVALID_CREDENTIALS',
    );
    await expectApiError(
      login({ identifier: 'nadie', password: caro.password }, fake.backend),
      401,
      'INVALID_CREDENTIALS',
    );
    await expectApiError(
      login({ identifier: 'a b', password: caro.password }, fake.backend),
      401,
      'INVALID_CREDENTIALS',
    );
  });
});

describe('username-available (RF-AUTH-02)', () => {
  it('says whether a username is free', async () => {
    expect(await usernameAvailable('caro.92', fake.backend)).toEqual({ available: true });
    await signup(caro, fake.backend);
    expect(await usernameAvailable('Caro.92', fake.backend)).toEqual({ available: false });
  });

  it('rejects an invalid or missing username', async () => {
    await expect(usernameAvailable(null, fake.backend)).rejects.toThrow();
    await expect(usernameAvailable('ab', fake.backend)).rejects.toThrow();
  });
});

describe('recover (RF-AUTH-05)', () => {
  it('never fails or reveals anything, even if sending the email fails', async () => {
    fake.backend.sendPasswordRecovery = vi.fn(async () => {
      throw new Error('smtp');
    });
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(recover({ email: 'nadie@correo.co' }, fake.backend)).resolves.toBeUndefined();
  });
});

describe('rate limit (docs/07 › Límites)', () => {
  it('allows 10 attempts per IP every 10 minutes', () => {
    let t = 0;
    const hit = createRateLimiter(10, 600_000, () => t);
    for (let i = 0; i < 10; i++) hit('1.2.3.4');
    expect(() => hit('1.2.3.4')).toThrow(ApiHttpError);
    expect(() => hit('5.6.7.8')).not.toThrow();
    t = 600_000;
    expect(() => hit('1.2.3.4')).not.toThrow();
  });
});

describe('account (RF-SET-03, RF-AUTH-09)', () => {
  async function caroUser() {
    const res = await signup(caro, fake.backend);
    return { id: res.profile.id, email: caro.email };
  }

  it('changes the password only with the current one', async () => {
    const user = await caroUser();
    await expectApiError(
      changePassword(user, { currentPassword: 'mala1234', newPassword: 'nueva5678' }, fake.backend),
      401,
      'INVALID_CREDENTIALS',
    );
    await changePassword(
      user,
      { currentPassword: caro.password, newPassword: 'nueva5678' },
      fake.backend,
    );
    await expectApiError(
      login({ identifier: 'caro.92', password: caro.password }, fake.backend),
      401,
      'INVALID_CREDENTIALS',
    );
    expect(
      (await login({ identifier: 'caro.92', password: 'nueva5678' }, fake.backend)).profile.id,
    ).toBe(user.id);
  });

  it('rejects a weak or repeated new password', async () => {
    const user = await caroUser();
    await expect(
      changePassword(user, { currentPassword: caro.password, newPassword: 'corta' }, fake.backend),
    ).rejects.toThrow(ZodError);
    await expect(
      changePassword(
        user,
        { currentPassword: caro.password, newPassword: caro.password },
        fake.backend,
      ),
    ).rejects.toThrow(/distinta de la actual/);
  });

  it('deletes the account only when the username matches', async () => {
    const user = await caroUser();
    await expectApiError(
      deleteAccount(user, { confirmUsername: 'otra' }, fake.backend),
      400,
      'VALIDATION_ERROR',
    );
    expect(fake.backend.deleteAccount).not.toHaveBeenCalled();
    await deleteAccount(user, { confirmUsername: ' @Caro.92 ' }, fake.backend);
    expect(fake.users.size).toBe(0);
    expect(fake.profiles.size).toBe(0);
  });
});
