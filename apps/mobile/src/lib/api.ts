import { apiErrorSchema, type ApiErrorCode } from '@numis/shared';
import type { z } from 'zod';

/** Error from the API, or `NETWORK` when there was no answer (no internet, server down). */
export class ApiError extends Error {
  constructor(
    readonly code: ApiErrorCode | 'NETWORK',
    message: string,
    readonly status = 0,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface ApiRequest<T> {
  method?: 'GET' | 'POST' | 'DELETE';
  body?: unknown;
  token?: string;
  /** Validates the answer with the shared schema; omit for empty answers (202/204). */
  schema?: z.ZodType<T>;
}

/** Calls `${baseUrl}/api/v1${path}`. Only src/features/auth and src/sync use it (CLAUDE.md, regla 1). */
export async function apiRequest<T = void>(
  baseUrl: string,
  path: string,
  { method = 'GET', body, token, schema }: ApiRequest<T> = {},
  fetchFn: typeof fetch = fetch,
): Promise<T> {
  let res: Response;
  try {
    res = await fetchFn(`${baseUrl}/api/v1${path}`, {
      method,
      headers: {
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('NETWORK', 'Sin conexión. Revisa tu internet e intenta de nuevo.');
  }

  const json: unknown = res.status === 202 || res.status === 204 ? undefined : await res.json().catch(() => undefined);
  if (!res.ok) {
    const parsed = apiErrorSchema.safeParse(json);
    if (parsed.success) throw new ApiError(parsed.data.error.code, parsed.data.error.message, res.status);
    throw new ApiError('INTERNAL', 'Algo salió mal. Intenta de nuevo.', res.status);
  }
  return (schema ? schema.parse(json) : undefined) as T;
}
