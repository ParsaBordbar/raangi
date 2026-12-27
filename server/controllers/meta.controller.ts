import type { Request, Response } from 'express';
import { getMeta } from '../models/meta.model.js';

export function show(_req: Request, res: Response): void {
  res.json(getMeta());
}
