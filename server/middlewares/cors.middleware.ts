import type { NextFunction, Request, Response } from 'express';
import { config } from '../configs/config.js';

const allowed = new Set(config.cors.origins);

/**
 * Cross-origin credentials for the split deployment: the client on
 * raangi.ir (GitHub Pages) calling api.raangi.ir. Same-origin dev
 * requests carry no Origin header and pass through untouched.
 */
export function allowCors(req: Request, res: Response, next: NextFunction): void {
  const origin = req.headers.origin;
  if (origin) {
    res.setHeader('Vary', 'Origin');
    if (allowed.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      res.setHeader('Access-Control-Max-Age', '600');
    }
  }
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
}
