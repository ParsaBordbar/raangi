import type { Request, Response } from 'express';
import { findPaletteByIdKey } from '../models/palette.model.js';
import { fail } from '../utils/errors.js';
import { parsePaletteParam, renderPalettePng } from '../utils/ogImage.util.js';

// Share images are stable per palette; let scrapers and browsers keep them.
const CACHE_CONTROL = 'public, max-age=86400, stale-while-revalidate=604800';

function sendPalettePng(res: Response, colors: string[]): void {
  const png = renderPalettePng(colors);
  if (!png) fail(404, 'Not found.');
  res.set('Content-Type', 'image/png');
  res.set('Cache-Control', CACHE_CONTROL);
  res.send(png);
}

export function paletteById(req: Request, res: Response): void {
  const key = String(req.params.key).replace(/\.png$/i, '');
  if (!/^\d+$/.test(key)) fail(404, 'Not found.');
  const row = findPaletteByIdKey(key);
  if (!row) fail(404, 'Not found.');
  sendPalettePng(res, JSON.parse(row.colors) as string[]);
}

export function paletteByParam(req: Request, res: Response): void {
  const param = typeof req.query.p === 'string' ? req.query.p : '';
  const colors = parsePaletteParam(param);
  if (!colors) fail(404, 'Not found.');
  sendPalettePng(res, colors);
}
