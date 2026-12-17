import { createHash, randomBytes } from 'node:crypto';
import { newId } from '@numis/shared';
import { z } from 'zod';
import { ApiHttpError } from '@/lib/http';

/*
 * Personal tokens (HU-81, docs/15 › B1): the Numis MCP server, running on the user's computer,
 * reads their finances with a token they create in the web panel. Only its SHA-256 hash is
 * stored; the token is shown once. It can only read (GET /mcp/data), never write.
 */

export const TOKEN_PREFIX = 'nmx_';
export const MAX_ACTIVE_TOKENS = 5;

export interface TokenRow {
  id: string;
  user_id: string;
  name: string;
  token_hash: string;
  created_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
}

/** What the panel lists: never the hash. */
export type TokenView = Pick<TokenRow, 'id' | 'name' | 'created_at' | 'last_used_at'>;

export interface TokenBackend {
  insert(row: Omit<TokenRow, 'last_used_at' | 'revoked_at'>): Promise<void>;
  /** Not revoked, newest first. */
  listActive(userId: string): Promise<TokenRow[]>;
  findActiveByHash(hash: string): Promise<TokenRow | null>;
  /** Only the user's own token; false if it doesn't exist or was already revoked. */
  revoke(userId: string, id: string, at: string): Promise<boolean>;
  touch(id: string, at: string): Promise<void>;
}

export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

const toView = ({ id, name, created_at, last_used_at }: TokenRow): TokenView => ({ id, name, created_at, last_used_at });

const createSchema = z.object({ name: z.string().trim().min(1, 'Ponle un nombre').max(40) });

/** POST /web/tokens → `{ token, ... }`: the only moment the token is visible. */
export async function createToken(
  userId: string,
  body: unknown,
  backend: TokenBackend,
  now: Date = new Date(),
): Promise<TokenView & { token: string }> {
  const { name } = createSchema.parse(body);
  if ((await backend.listActive(userId)).length >= MAX_ACTIVE_TOKENS) {
    throw new ApiHttpError(409, 'LIMIT_REACHED', `Ya tienes ${MAX_ACTIVE_TOKENS} tokens. Revoca uno para crear otro.`);
  }
  const token = TOKEN_PREFIX + randomBytes(32).toString('base64url');
  const row = { id: newId(), user_id: userId, name, token_hash: hashToken(token), created_at: now.toISOString() };
  await backend.insert(row);
  return { ...toView({ ...row, last_used_at: null, revoked_at: null }), token };
}

export async function listTokens(userId: string, backend: TokenBackend): Promise<TokenView[]> {
  return (await backend.listActive(userId)).map(toView);
}

export async function revokeToken(userId: string, id: string, backend: TokenBackend, now: Date = new Date()): Promise<void> {
  if (!z.uuid().safeParse(id).success || !(await backend.revoke(userId, id, now.toISOString()))) {
    throw new ApiHttpError(404, 'NOT_FOUND', 'Ese token no existe o ya estaba revocado');
  }
}

/** The user of a `Authorization: Bearer nmx_…` request, or 401. Records when it was last used. */
export async function requireTokenUser(request: Request, backend: TokenBackend, now: Date = new Date()): Promise<string> {
  const header = request.headers.get('authorization') ?? '';
  const token = /^Bearer\s+(nmx_[A-Za-z0-9_-]{20,})$/i.exec(header.trim())?.[1];
  const row = token ? await backend.findActiveByHash(hashToken(token)) : null;
  if (!row) throw new ApiHttpError(401, 'UNAUTHORIZED', 'Token personal inválido o revocado');
  await backend.touch(row.id, now.toISOString());
  return row.user_id;
}
