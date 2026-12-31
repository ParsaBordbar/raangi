import { all, count, one, run } from '../services/db.service.js';

export interface UserRow {
  id: number;
  email: string;
  username: string;
  name: string;
  bio: string;
  avatar: string | null;
  password_hash: string;
  created_at: string;
}

export interface UserStats {
  colors: number;
  palettes: number;
  likes: number;
}

export interface UserProfile {
  username: string;
  name: string;
  bio: string;
  avatar: string | null;
  createdAt: string;
  stats: UserStats;
  id?: number;
  email?: string;
}

export interface CreatorSummary {
  username: string;
  name: string;
  avatar: string | null;
  colors: number;
  palettes: number;
}

export function findUserById(id: number): UserRow | undefined {
  return one<UserRow>('SELECT * FROM users WHERE id=?', id);
}

export function findUserByEmail(email: string): UserRow | undefined {
  return one<UserRow>('SELECT * FROM users WHERE email=?', email);
}

export function findUserByUsername(username: string): UserRow | undefined {
  return one<UserRow>('SELECT * FROM users WHERE username=?', username);
}

export function userFieldExists(field: 'username' | 'email', value: string): boolean {
  return Boolean(one<{ id: number }>('SELECT id FROM users WHERE ' + field + '=?', value));
}

export function createUser(input: {
  email: string;
  username: string;
  name: string;
  passwordHash: string;
  createdAt: string;
}): number {
  return run(
    'INSERT INTO users(email,username,name,password_hash,created_at) VALUES (?,?,?,?,?)',
    input.email,
    input.username,
    input.name,
    input.passwordHash,
    input.createdAt
  ).lastInsertRowid;
}

export function updateUserProfile(id: number, name: string, bio: string): void {
  run('UPDATE users SET name=?,bio=? WHERE id=?', name, bio, id);
}

export function countUserItems(kind: 'color' | 'palette', userId: number): number {
  return count(kind + 's WHERE created_by=?', userId);
}

function countUserLikes(kind: 'color' | 'palette', userId: number): number {
  return count(
    kind + '_likes JOIN ' + kind + 's ON ' + kind + 's.id=' + kind + '_id WHERE created_by=?',
    userId
  );
}

export function profileFor(user: UserRow, privateFields = false): UserProfile {
  const stats: UserStats = {
    colors: countUserItems('color', user.id),
    palettes: countUserItems('palette', user.id),
    likes: countUserLikes('color', user.id) + countUserLikes('palette', user.id),
  };

  return {
    username: user.username,
    name: user.name,
    bio: user.bio,
    avatar: user.avatar,
    createdAt: user.created_at,
    stats,
    ...(privateFields ? { id: user.id, email: user.email } : {}),
  };
}

export function listCreators(): CreatorSummary[] {
  // Featured shelf on the landing page:
  // - raangi first, parsabordbar second (always pinned).
  // - Everyone else must have added at least one color or palette to appear.
  return all<CreatorSummary>(
    `SELECT username,name,avatar,
      (SELECT count(*) FROM colors WHERE created_by=u.id) AS colors,
      (SELECT count(*) FROM palettes WHERE created_by=u.id) AS palettes
      FROM users u
      WHERE username IN ('raangi','parsabordbar') OR (colors+palettes) > 0
      ORDER BY CASE username
          WHEN 'raangi' THEN 0
          WHEN 'parsabordbar' THEN 1
          ELSE 2
        END,
        (colors+palettes) DESC,username
      LIMIT 12`
  );
}
