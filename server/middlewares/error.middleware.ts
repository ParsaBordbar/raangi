import type { NextFunction, Request, Response } from 'express';
import { logger } from '../logger.js';
import type { HttpError } from '../utils/errors.js';

export function apiNotFound(_req: Request, res: Response): void {
  res.status(404).json({ error: 'Endpoint not found.' });
}

export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  const err = error as Partial<HttpError> & { status?: number; message?: string };
  const status = typeof err.status === 'number' ? err.status : 500;
  if (status >= 500) logger.error('Request failed', error);
  res.status(status).json({
    error: status >= 500 ? 'Internal server error.' : err.message,
    field: err.field,
    ...(err.extra ?? {}),
  });
}
