import { createHash, randomBytes } from 'node:crypto';
import { config } from '../configs/config.js';
import { one, run } from '../services/db.service.js';
import type { UserRow } from './user.model.js';

export const digestToken = (token: string) => createHash('sha256').update(token).digest('hex');

export function createSession(userId: number): string {
  const token = randomBytes(32).toString('hex');
  run(
    'INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES (?,?,?,?)',
    digestToken(token),
    userId,
    new Date(Date.now() + config.cookie.maxAge).toISOString(),
    new Date().toISOString()
  );
  return token;
}

export function findUserByTokenHash(tokenHash: string, now: string): UserRow | undefined {
  return one<UserRow>(
    'SELECT users.* FROM sessions JOIN users ON user_id=users.id WHERE token_hash=? AND expires_at>?',
    tokenHash,
    now
  );
}

export function deleteSession(tokenHash: string): void {
  run('DELETE FROM sessions WHERE token_hash=?', tokenHash);
}
