import type { SQLInputValue } from 'node:sqlite';
import { all, count, one, run } from '../services/db.service.js';
import type { ListOptions } from './color.model.js';

export interface PaletteRow {
  id: number;
  name: string;
  description: string;
  colors: string;
  tags: string;
  created_by: number;
  created_at: string;
}

export interface PaletteItem {
  id: number;
  name: string;
  description: string;
  colors: string[];
  tags: string[];
  createdAt: string;
  createdBy: { username: string; name: string };
  likes: number;
  likedByMe: boolean;
}

interface PaletteItemRow extends PaletteRow {
  username: string;
  creator: string;
  likes: number;
  liked: number;
}

const SELECT_ITEMS = `SELECT i.*,u.username,u.name AS creator,
  (SELECT count(*) FROM palette_likes WHERE palette_id=i.id) AS likes,
  EXISTS(SELECT 1 FROM palette_likes WHERE palette_id=i.id AND user_id=?) AS liked
  FROM palettes i JOIN users u ON i.created_by=u.id`;

function mapPalette(row: PaletteItemRow): PaletteItem {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    tags: JSON.parse(row.tags) as string[],
    createdAt: row.created_at,
    createdBy: { username: row.username, name: row.creator },
    likes: Number(row.likes),
    likedByMe: Boolean(row.liked),
    colors: (JSON.parse(row.colors) as string[]).map((color) => '#' + color),
  };
}

function buildFilters(q?: string, tag?: string): { where: string; args: SQLInputValue[] } {
  const filters: string[] = [];
  const args: SQLInputValue[] = [];

  if (typeof q === 'string' && q.trim()) {
    const term = q.trim();
    filters.push('(i.name LIKE ? OR i.description LIKE ? OR i.tags LIKE ? OR i.colors LIKE ?)');
    args.push('%' + term + '%', '%' + term + '%', '%' + term + '%', '%' + term.replace(/^#/, '') + '%');
  }

  if (typeof tag === 'string' && tag) {
    filters.push('EXISTS(SELECT 1 FROM json_each(i.tags) WHERE value=? COLLATE NOCASE)');
    args.push(tag);
  }

  return { where: filters.length ? 'WHERE ' + filters.join(' AND ') : '', args };
}

export function listPalettes(
  viewerId: number | null,
  options: ListOptions
): { items: PaletteItem[]; total: number; limit: number; offset: number } {
  const { where, args } = buildFilters(options.q, options.tag);
  const order = (options.sort === 'new' ? '' : 'likes DESC, ') + 'i.created_at DESC,i.id DESC';
  const rows = all<PaletteItemRow>(
    SELECT_ITEMS + ' ' + where + ' ORDER BY ' + order + ' LIMIT ? OFFSET ?',
    viewerId,
    ...args,
    options.limit,
    options.offset
  );
  const total = count('palettes i ' + where, ...args);
  return { items: rows.map(mapPalette), total, limit: options.limit, offset: options.offset };
}

export function listPalettesByCreator(viewerId: number | null, creatorId: number): PaletteItem[] {
  return all<PaletteItemRow>(
    SELECT_ITEMS + ' WHERE i.created_by=? ORDER BY i.id DESC',
    viewerId,
    creatorId
  ).map(mapPalette);
}

export function findPaletteByIdKey(key: string): PaletteRow | undefined {
  return one<PaletteRow>('SELECT * FROM palettes WHERE id=?', key);
}

export function getPaletteItemById(viewerId: number | null, id: number): PaletteItem | undefined {
  const row = one<PaletteItemRow>(SELECT_ITEMS + ' WHERE i.id=?', viewerId, id);
  return row ? mapPalette(row) : undefined;
}

export function createPalette(input: {
  colors: string[];
  name: string;
  description: string;
  tags: string[];
  userId: number;
  createdAt: string;
}): number {
  return run(
    'INSERT INTO palettes(name,description,tags,created_by,created_at,colors) VALUES (?,?,?,?,?,?)',
    input.name,
    input.description,
    JSON.stringify(input.tags),
    input.userId,
    input.createdAt,
    JSON.stringify(input.colors)
  ).lastInsertRowid;
}

export function deletePalette(id: number): void {
  run('DELETE FROM palettes WHERE id=?', id);
}
