import { one, run } from '../services/db.service.js';
import type { UserRow } from './user.model.js';

export type OAuthProvider = 'google' | 'github';

export function findUserByOAuth(provider: OAuthProvider, providerId: string): UserRow | undefined {
  return one<UserRow>(
    `SELECT users.* FROM oauth_accounts
      JOIN users ON users.id=oauth_accounts.user_id
      WHERE oauth_accounts.provider=? AND oauth_accounts.provider_id=?`,
    provider,
    providerId
  );
}

export function linkOAuthAccount(
  provider: OAuthProvider,
  providerId: string,
  userId: number
): void {
  run(
    'INSERT OR IGNORE INTO oauth_accounts(provider,provider_id,user_id,created_at) VALUES (?,?,?,?)',
    provider,
    providerId,
    userId,
    new Date().toISOString()
  );
}
