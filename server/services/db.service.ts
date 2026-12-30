import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { config } from '../configs/config.js';
import { hashPassword } from '../utils/password.util.js';

const databasePath = config.databasePath;
mkdirSync(dirname(databasePath), { recursive: true });

export const db = new DatabaseSync(databasePath);

export function one<T>(sql: string, ...args: SQLInputValue[]): T | undefined {
  return db.prepare(sql).get(...args) as T | undefined;
}

export function all<T>(sql: string, ...args: SQLInputValue[]): T[] {
  return db.prepare(sql).all(...args) as T[];
}

export function run(
  sql: string,
  ...args: SQLInputValue[]
): { changes: number; lastInsertRowid: number } {
  const result = db.prepare(sql).run(...args);
  return {
    changes: Number(result.changes),
    lastInsertRowid: Number(result.lastInsertRowid),
  };
}

export function count(sql: string, ...args: SQLInputValue[]): number {
  return Number(one<{ n: number }>('SELECT count(*) AS n FROM ' + sql, ...args)?.n ?? 0);
}

db.exec('PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON; BEGIN IMMEDIATE');
try {
  const initialized = db.prepare("SELECT 1 FROM sqlite_schema WHERE name='users'").get();
  if (!initialized) {
    db.exec(readFileSync(join(config.paths.dataDir, 'schema.sql'), 'utf8'));
    const seed = JSON.parse(
      readFileSync(join(config.paths.dataDir, 'seed.json'), 'utf8')
    ) as Record<string, Array<Record<string, unknown>>>;
    for (const [table, rows] of Object.entries(seed)) {
      for (const row of rows) {
        if (table === 'users') {
          const username = String(row.username);
          if (!row.email) row.email = username + '@seed.invalid';
          if (!row.password_hash) row.password_hash = hashPassword(randomBytes(32).toString('hex'));
        }
        const keys = Object.keys(row);
        db.prepare(
          'INSERT INTO ' +
            table +
            '(' +
            keys.join(',') +
            ') VALUES (' +
            keys.map(() => '?').join(',') +
            ')'
        ).run(...(Object.values(row) as SQLInputValue[]));
      }
    }
  }
  db.exec(
    `CREATE TABLE IF NOT EXISTS oauth_accounts (
      provider TEXT NOT NULL,
      provider_id TEXT NOT NULL,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL,
      PRIMARY KEY (provider, provider_id)
    );
    CREATE INDEX IF NOT EXISTS idx_oauth_accounts_user ON oauth_accounts(user_id);`
  );
  // Older databases predate the avatar column — add it idempotently.
  const hasAvatar = db
    .prepare("SELECT 1 FROM pragma_table_info('users') WHERE name='avatar'")
    .get();
  if (!hasAvatar) db.exec('ALTER TABLE users ADD COLUMN avatar TEXT');
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(new Date().toISOString());
  db.exec('COMMIT');
} catch (error) {
  db.exec('ROLLBACK');
  throw error;
}
