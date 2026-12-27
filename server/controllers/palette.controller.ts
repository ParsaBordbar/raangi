import type { Request, Response } from 'express';
import { config } from '../configs/config.js';
import { requireUser } from '../middlewares/session.middleware.js';
import { toggleLike } from '../models/like.model.js';
import {
  createPalette,
  deletePalette,
  findPaletteByIdKey,
  getPaletteItemById,
  listPalettes,
  type PaletteRow,
} from '../models/palette.model.js';
import { countUserItems } from '../models/user.model.js';
import { fail } from '../utils/errors.js';
import { hex, pageInt, requiredString } from '../utils/validation.js';

function lookupPalette(req: Request): PaletteRow {
  const row = findPaletteByIdKey(String(req.params.key));
  if (!row) fail(404, 'Item not found.');
  return row;
}

export function index(req: Request, res: Response): void {
  const q = typeof req.query.q === 'string' ? req.query.q : undefined;
  const tag = typeof req.query.tag === 'string' ? req.query.tag : undefined;
  const sort = typeof req.query.sort === 'string' ? req.query.sort : undefined;
  const limit = Math.max(
    1,
    Math.min(config.limits.maxPageSize, pageInt(req.query.limit) || config.limits.defaultPageSize)
  );
  const offset = Math.max(0, pageInt(req.query.offset) || 0);

  res.json(listPalettes(req.user?.id ?? null, { q, tag, sort, limit, offset }));
}

export function show(req: Request, res: Response): void {
  const row = lookupPalette(req);
  res.json({ palette: getPaletteItemById(req.user?.id ?? null, row.id) });
}

export function store(req: Request, res: Response): void {
  const userId = requireUser(req);
  const name = requiredString(req.body.name, 'name', 1, 80);
  const description = requiredString(req.body.description ?? '', 'description', 0, 500);
  const tags = req.body.tags ?? [];

  if (!Array.isArray(tags) || tags.length > config.limits.tagsPerItem) {
    fail(422, 'Choose up to five tags.', 'tags');
  }
  const normalizedTags = [
    ...new Set(tags.map((tag: unknown) => requiredString(tag, 'tags', 1, 30).toLowerCase())),
  ];

  if (countUserItems('palette', userId) >= config.limits.palettesPerUser) {
    fail(422, 'Account limit reached.');
  }

  const colors = req.body.colors;
  if (
    !Array.isArray(colors) ||
    colors.length < config.limits.paletteColorsMin ||
    colors.length > config.limits.paletteColorsMax
  ) {
    fail(422, 'Choose 3–6 colors.', 'colors');
  }
  const normalizedColors = colors.map(hex);
  if (new Set(normalizedColors).size < 2) {
    fail(422, 'Choose at least two distinct colors.', 'colors');
  }

  const id = createPalette({
    colors: normalizedColors,
    name,
    description,
    tags: normalizedTags,
    userId,
    createdAt: new Date().toISOString(),
  });
  res.status(201).json({ palette: getPaletteItemById(userId, id) });
}

export function destroy(req: Request, res: Response): void {
  const userId = requireUser(req);
  const row = lookupPalette(req);
  if (row.created_by !== userId) fail(403, 'Only the creator can delete this item.');
  deletePalette(row.id);
  res.json({ ok: true });
}

export function like(req: Request, res: Response): void {
  const userId = requireUser(req);
  const row = lookupPalette(req);
  res.json(toggleLike('palette', row.id, userId));
}
