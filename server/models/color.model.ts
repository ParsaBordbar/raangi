import type { SQLInputValue } from 'node:sqlite';
import { all, count, one, run } from '../services/db.service.js';

export interface ColorRow {
  id: number;
  hex: string;
  name: string;
  description: string;
  tags: string;
  created_by: number;
  created_at: string;
}

export interface ColorItem {
  id: number;
  hex: string;
  name: string;
  description: string;
  tags: string[];
  createdAt: string;
  createdBy: { username: string; name: string };
  likes: number;
  likedByMe: boolean;
}

interface ColorItemRow extends ColorRow {
  username: string;
  creator: string;
  likes: number;
  liked: number;
}

export interface ListOptions {
  q?: string;
  tag?: string;
  sort?: string;
  limit: number;
  offset: number;
}

const SELECT_ITEMS = `SELECT i.*,u.username,u.name AS creator,
  (SELECT count(*) FROM color_likes WHERE color_id=i.id) AS likes,
  EXISTS(SELECT 1 FROM color_likes WHERE color_id=i.id AND user_id=?) AS liked
  FROM colors i JOIN users u ON i.created_by=u.id`;

function mapColor(row: ColorItemRow): ColorItem {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    tags: JSON.parse(row.tags) as string[],
    createdAt: row.created_at,
    createdBy: { username: row.username, name: row.creator },
    likes: Number(row.likes),
    likedByMe: Boolean(row.liked),
    hex: '#' + row.hex,
  };
}

function buildFilters(q?: string, tag?: string): { where: string; args: SQLInputValue[] } {
  const filters: string[] = [];
  const args: SQLInputValue[] = [];

  if (typeof q === 'string' && q.trim()) {
    const term = q.trim();
    filters.push('(i.name LIKE ? OR i.description LIKE ? OR i.tags LIKE ? OR i.hex LIKE ?)');
    args.push('%' + term + '%', '%' + term + '%', '%' + term + '%', '%' + term.replace(/^#/, '') + '%');
  }

  if (typeof tag === 'string' && tag) {
    filters.push('EXISTS(SELECT 1 FROM json_each(i.tags) WHERE value=? COLLATE NOCASE)');
    args.push(tag);
  }

  return { where: filters.length ? 'WHERE ' + filters.join(' AND ') : '', args };
}

export function listColors(
  viewerId: number | null,
  options: ListOptions
): { items: ColorItem[]; total: number; limit: number; offset: number } {
  const { where, args } = buildFilters(options.q, options.tag);
  const order = (options.sort === 'new' ? '' : 'likes DESC, ') + 'i.created_at DESC,i.id DESC';
  const rows = all<ColorItemRow>(
    SELECT_ITEMS + ' ' + where + ' ORDER BY ' + order + ' LIMIT ? OFFSET ?',
    viewerId,
    ...args,
    options.limit,
    options.offset
  );
  const total = count('colors i ' + where, ...args);
  return { items: rows.map(mapColor), total, limit: options.limit, offset: options.offset };
}

export function listColorsByCreator(viewerId: number | null, creatorId: number): ColorItem[] {
  return all<ColorItemRow>(
    SELECT_ITEMS + ' WHERE i.created_by=? ORDER BY i.id DESC',
    viewerId,
    creatorId
  ).map(mapColor);
}

export function findColorByHex(hex: string): ColorRow | undefined {
  return one<ColorRow>('SELECT * FROM colors WHERE hex=?', hex);
}

export function findColorNameByHex(hex: string): { name: string } | undefined {
  return one<{ name: string }>('SELECT name FROM colors WHERE hex=?', hex);
}

export function getColorItemById(viewerId: number | null, id: number): ColorItem | undefined {
  const row = one<ColorItemRow>(SELECT_ITEMS + ' WHERE i.id=?', viewerId, id);
  return row ? mapColor(row) : undefined;
}

export function createColor(input: {
  hex: string;
  name: string;
  description: string;
  tags: string[];
  userId: number;
  createdAt: string;
}): number {
  return run(
    'INSERT INTO colors(name,description,tags,created_by,created_at,hex) VALUES (?,?,?,?,?,?)',
    input.name,
    input.description,
    JSON.stringify(input.tags),
    input.userId,
    input.createdAt,
    input.hex
  ).lastInsertRowid;
}

export function deleteColor(id: number): void {
  run('DELETE FROM colors WHERE id=?', id);
}
