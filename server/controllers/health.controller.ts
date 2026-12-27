import type { Request, Response } from 'express';

export function check(_req: Request, res: Response): void {
  res.json({ ok: true });
}
