import type { NextFunction, Request, Response } from 'express';
import { digestToken, findUserByTokenHash } from '../models/session.model.js';
import type { UserRow } from '../models/user.model.js';
import { fail } from '../utils/errors.js';

declare global {
  namespace Express {
    interface Request {
      tokenHash?: string;
      user?: UserRow;
    }
  }
}

export function attachSession(req: Request, _res: Response, next: NextFunction): void {
  const token = /(?:^|;\s*)session=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie || '')?.[1];
  req.tokenHash = token ? digestToken(token) : undefined;
  req.user = req.tokenHash
    ? findUserByTokenHash(req.tokenHash, new Date().toISOString())
    : undefined;
  req.body ??= {};
  next();
}

export function requireUser(req: Request): number {
  if (!req.user) fail(401, 'Sign in to continue.');
  return req.user.id;
}
