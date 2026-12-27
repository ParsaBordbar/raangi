import type { Request, Response } from 'express';
import { config } from '../configs/config.js';
import { requireUser } from '../middlewares/session.middleware.js';
import {
  createColor,
  deleteColor,
  findColorByHex,
  findColorNameByHex,
  getColorItemById,
  listColors,
  type ColorRow,
} from '../models/color.model.js';
import { toggleLike } from '../models/like.model.js';
import { countUserItems } from '../models/user.model.js';
import { fail } from '../utils/errors.js';
import { hex, pageInt, requiredString } from '../utils/validation.js';

function lookupColor(req: Request): ColorRow {
  const row = findColorByHex(hex(req.params.key));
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

  res.json(listColors(req.user?.id ?? null, { q, tag, sort, limit, offset }));
}

export function show(req: Request, res: Response): void {
  const row = lookupColor(req);
  res.json({ color: getColorItemById(req.user?.id ?? null, row.id) });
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

  if (countUserItems('color', userId) >= config.limits.colorsPerUser) {
    fail(422, 'Account limit reached.');
  }

  const code = hex(req.body.hex);
  const existing = findColorNameByHex(code);
  if (existing) {
    fail(409, 'This color already exists as ' + existing.name + '.', 'hex', { hex: '#' + code });
  }

  const id = createColor({
    hex: code,
    name,
    description,
    tags: normalizedTags,
    userId,
    createdAt: new Date().toISOString(),
  });
  res.status(201).json({ color: getColorItemById(userId, id) });
}

export function destroy(req: Request, res: Response): void {
  const userId = requireUser(req);
  const row = lookupColor(req);
  if (row.created_by !== userId) fail(403, 'Only the creator can delete this item.');
  deleteColor(row.id);
  res.json({ ok: true });
}

export function like(req: Request, res: Response): void {
  const userId = requireUser(req);
  const row = lookupColor(req);
  res.json(toggleLike('color', row.id, userId));
}
