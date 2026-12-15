import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { bearerToken, requireUser, type TokenVerifier } from './auth';
import { serverEnv } from './env';
import { ApiHttpError, toErrorResponse, withErrors } from './http';

const req = (authorization?: string) =>
  new Request('http://localhost/api/v1/x', {
    headers: authorization ? { authorization } : {},
  });

describe('error format (docs/07)', () => {
  it('maps ApiHttpError to its status and code', async () => {
    const res = toErrorResponse(new ApiHttpError(409, 'USERNAME_TAKEN', 'Ese usuario ya está pedido'));
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({
      error: { code: 'USERNAME_TAKEN', message: 'Ese usuario ya está pedido' },
    });
  });

  it('maps Zod errors to 400 with the failing fields', async () => {
    const parsed = z.object({ amount: z.int().positive() }).safeParse({ amount: -1 });
    const res = toErrorResponse(parsed.error);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(body.error.details.issues[0].path).toBe('amount');
  });

  it('hides unexpected errors behind INTERNAL', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = toErrorResponse(new Error('db password is hunter2'));
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain('hunter2');
    spy.mockRestore();
  });

  it('withErrors catches what the handler throws', async () => {
    const handler = withErrors(async () => {
      throw new ApiHttpError(403, 'FORBIDDEN', 'No');
    });
    expect((await handler()).status).toBe(403);
    const ok = withErrors(async () => Response.json({ ok: true }));
    expect((await ok()).status).toBe(200);
  });
});

describe('token reading', () => {
  it('extracts the bearer token', () => {
    expect(bearerToken(req('Bearer abc.def.ghi'))).toBe('abc.def.ghi');
    expect(bearerToken(req('bearer abc'))).toBe('abc');
    expect(bearerToken(req('Basic abc'))).toBeNull();
    expect(bearerToken(req())).toBeNull();
  });

  const verifier: TokenVerifier = async (token) =>
    token === 'good' ? { id: '0193f0c2-0000-7000-8000-000000000001', email: 'caro@example.com' } : null;

  it('returns the user of a valid token', async () => {
    await expect(requireUser(req('Bearer good'), verifier)).resolves.toMatchObject({
      email: 'caro@example.com',
    });
  });

  it('rejects missing and invalid tokens with 401', async () => {
    await expect(requireUser(req(), verifier)).rejects.toMatchObject({ status: 401, code: 'UNAUTHORIZED' });
    await expect(requireUser(req('Bearer bad'), verifier)).rejects.toMatchObject({ status: 401 });
  });
});

describe('serverEnv', () => {
  it('validates the variables and says which ones are missing', () => {
    expect(() => serverEnv({ SUPABASE_URL: 'no-es-url' })).toThrow(/SUPABASE_URL.*SUPABASE_PUBLISHABLE_KEY/);
    expect(
      serverEnv({
        SUPABASE_URL: 'https://abc.supabase.co',
        SUPABASE_PUBLISHABLE_KEY: 'pk',
        SUPABASE_SECRET_KEY: 'sk',
      }).SUPABASE_URL,
    ).toBe('https://abc.supabase.co');
  });
});
