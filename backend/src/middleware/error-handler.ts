import type { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError } from '../errors/app-error';

/** Every error response has this one shape, so clients handle errors in one place. */
export interface ErrorBody {
  error: { code: string; message: string; details?: unknown };
}

/** Unknown routes get a JSON 404 instead of Express's HTML page. */
export const notFoundHandler: RequestHandler = (req, res) => {
  const body: ErrorBody = {
    error: { code: 'NOT_FOUND', message: `Route ${req.method} ${req.path} not found` },
  };
  res.status(404).json(body);
};

/** True for the error express.json() raises on a body that is not valid JSON. */
function isJsonParseError(err: unknown): boolean {
  return (
    err instanceof SyntaxError && (err as SyntaxError & { type?: string }).type === 'entity.parse.failed'
  );
}

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    const body: ErrorBody = { error: { code: err.code, message: err.message } };
    if (err.details !== undefined) body.error.details = err.details;
    res.status(err.status).json(body);
    return;
  }

  if (isJsonParseError(err)) {
    const body: ErrorBody = {
      error: { code: 'INVALID_JSON', message: 'Request body is not valid JSON' },
    };
    res.status(400).json(body);
    return;
  }

  // Anything else is a bug: log it, but never leak internals to the client.
  console.error(err);
  const body: ErrorBody = { error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' } };
  res.status(500).json(body);
};
