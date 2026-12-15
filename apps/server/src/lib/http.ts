import { unstable_rethrow } from 'next/navigation';
import { ZodError } from 'zod';
import type { ApiError, ApiErrorCode } from '@numis/shared';

/** Error with an HTTP status and one of the codes in docs/07 › Convenciones. */
export class ApiHttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: ApiErrorCode,
    message: string,
    readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'ApiHttpError';
  }
}

export function errorResponse(
  status: number,
  code: ApiErrorCode,
  message: string,
  details?: Record<string, unknown>,
): Response {
  const body: ApiError = { error: { code, message, ...(details ? { details } : {}) } };
  return Response.json(body, { status });
}

/** Turns any thrown value into the standard error body. Never leaks internals. */
export function toErrorResponse(error: unknown): Response {
  if (error instanceof ApiHttpError) {
    return errorResponse(error.status, error.code, error.message, error.details);
  }
  if (error instanceof ZodError) {
    return errorResponse(400, 'VALIDATION_ERROR', 'Datos inválidos', {
      issues: error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
    });
  }
  console.error('[api] error no controlado', error);
  return errorResponse(500, 'INTERNAL', 'Algo salió mal. Intenta de nuevo.');
}

type Handler<Args extends unknown[]> = (...args: Args) => Promise<Response>;

/** Wraps a route handler so every error uses the same shape. */
export function withErrors<Args extends unknown[]>(handler: Handler<Args>): Handler<Args> {
  return async (...args) => {
    try {
      return await handler(...args);
    } catch (error) {
      // Deja pasar las señales internas de Next (p. ej. al prerenderizar con connection()).
      unstable_rethrow(error);
      return toErrorResponse(error);
    }
  };
}
