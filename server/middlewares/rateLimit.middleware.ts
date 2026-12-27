import type { NextFunction, Request, Response } from 'express';
import { config } from '../configs/config.js';
import { fail } from '../utils/errors.js';

const attempts = new Map<string, number>();
setInterval(() => attempts.clear(), config.rateLimit.windowMs).unref();

export function rateLimitWrites(req: Request, _res: Response, next: NextFunction): void {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    const key = req.user ? 'user:' + req.user.id : 'ip:' + (req.ip ?? 'unknown');
    const count = (attempts.get(key) || 0) + 1;
    attempts.set(key, count);
    if (count > config.rateLimit.maxWrites) {
      fail(429, 'Too many requests. Try again in a minute.');
    }
  }
  next();
}
