import type { ApiErrorCode } from '@tasks/shared';
import type { ErrorRequestHandler, RequestHandler } from 'express';

/** An API error, sent as `{ error }` with its HTTP status. */
export class ApiError extends Error {
  override readonly name = 'ApiError';

  constructor(
    readonly status: number,
    readonly code: ApiErrorCode,
  ) {
    super(code);
  }
}

/** 404 `not_found` for any `/api` path no router answered. */
export const apiNotFound: RequestHandler = (_req, res) => {
  res.status(404).json({ error: 'not_found' });
};

/**
 * Express error middleware: ApiError becomes its status and code, a malformed JSON body becomes
 * 400 `invalid_request`, any other body-parser error (too large: 413, unsupported charset or
 * encoding: 415) keeps its status with `invalid_request`, and anything else is logged and
 * answered with 500.
 */
export const apiErrorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ApiError) {
    res.status(error.status).json({ error: error.code });
    return;
  }
  if ((error as { type?: string }).type === 'entity.parse.failed') {
    res.status(400).json({ error: 'invalid_request' });
    return;
  }
  const { status, expose } = error as { status?: unknown; expose?: unknown };
  if (expose === true && typeof status === 'number' && status >= 400 && status < 500) {
    res.status(status).json({ error: 'invalid_request' });
    return;
  }
  console.error(error);
  res.status(500).json({ error: 'internal_error' });
};
