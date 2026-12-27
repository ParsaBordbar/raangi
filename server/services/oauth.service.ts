import { randomBytes } from 'node:crypto';
import { config } from '../configs/config.js';
import {
  findUserByOAuth,
  linkOAuthAccount,
  type OAuthProvider,
} from '../models/oauth.model.js';
import {
  createUser,
  findUserByEmail,
  findUserById,
  userFieldExists,
  type UserRow,
} from '../models/user.model.js';
import { hashPassword } from '../utils/password.util.js';

export interface OAuthProfile {
  provider: OAuthProvider;
  providerId: string;
  email: string;
  name: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function providerSettings(provider: OAuthProvider) {
  return provider === 'google' ? config.oauth.google : config.oauth.github;
}

export function isOAuthConfigured(provider: OAuthProvider): boolean {
  const settings = providerSettings(provider);
  return Boolean(settings.clientId && settings.clientSecret);
}

export function buildAuthorizeUrl(provider: OAuthProvider, state: string): string {
  const settings = providerSettings(provider);
  if (provider === 'google') {
    const params = new URLSearchParams({
      client_id: settings.clientId,
      redirect_uri: settings.callbackUrl,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      prompt: 'select_account',
    });
    return 'https://accounts.google.com/o/oauth2/v2/auth?' + params.toString();
  }

  const params = new URLSearchParams({
    client_id: settings.clientId,
    redirect_uri: settings.callbackUrl,
    scope: 'user:email',
    state,
  });
  return 'https://github.com/login/oauth/authorize?' + params.toString();
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(10_000) });
  const data = (await response.json().catch(() => null)) as T | null;
  if (!response.ok || data === null) {
    throw new Error('OAuth provider request failed with status ' + response.status + '.');
  }
  return data;
}

async function exchangeGoogleCode(code: string): Promise<OAuthProfile> {
  const token = await fetchJson<{ access_token?: string; error?: string }>(
    'https://oauth2.googleapis.com/token',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: new URLSearchParams({
        code,
        client_id: config.oauth.google.clientId,
        client_secret: config.oauth.google.clientSecret,
        redirect_uri: config.oauth.google.callbackUrl,
        grant_type: 'authorization_code',
      }),
    }
  );
  if (!token.access_token) throw new Error('Google did not return an access token.');

  const info = await fetchJson<{
    sub?: string;
    email?: string;
    email_verified?: boolean;
    name?: string;
    given_name?: string;
  }>('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { Authorization: 'Bearer ' + token.access_token, Accept: 'application/json' },
  });

  if (!info.sub || !info.email) throw new Error('Google did not return a profile.');
  if (info.email_verified !== true) {
    throw new Error('Your Google email address is not verified.');
  }

  return {
    provider: 'google',
    providerId: String(info.sub),
    email: info.email,
    name: info.name || info.given_name || info.email.split('@')[0] || '',
  };
}

async function exchangeGithubCode(code: string): Promise<OAuthProfile> {
  const token = await fetchJson<{ access_token?: string; error?: string; error_description?: string }>(
    'https://github.com/login/oauth/access_token',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: new URLSearchParams({
        code,
        client_id: config.oauth.github.clientId,
        client_secret: config.oauth.github.clientSecret,
        redirect_uri: config.oauth.github.callbackUrl,
      }),
    }
  );
  if (!token.access_token) {
    throw new Error(token.error_description || 'GitHub did not return an access token.');
  }

  const headers = {
    Authorization: 'Bearer ' + token.access_token,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'raangi-colors',
  };

  const profile = await fetchJson<{
    id?: number;
    login?: string;
    name?: string | null;
    email?: string | null;
  }>('https://api.github.com/user', { headers });

  if (!profile.id) throw new Error('GitHub did not return a profile.');

  const emails = await fetchJson<Array<{ email?: string; primary?: boolean; verified?: boolean }>>(
    'https://api.github.com/user/emails',
    { headers }
  );
  const verified = emails.find((entry) => entry.primary && entry.verified && entry.email)
    ?? emails.find((entry) => entry.verified && entry.email);
  if (!verified?.email) {
    throw new Error('Your GitHub account needs a verified email address.');
  }

  return {
    provider: 'github',
    providerId: String(profile.id),
    email: verified.email,
    name: profile.name || profile.login || verified.email.split('@')[0] || '',
  };
}

export function exchangeCode(provider: OAuthProvider, code: string): Promise<OAuthProfile> {
  return provider === 'google' ? exchangeGoogleCode(code) : exchangeGithubCode(code);
}

function safeUsernameBase(email: string): string {
  const local = (email.split('@')[0] || '').toLowerCase();
  let base = local.replace(/[^a-z0-9_.]/g, '').replace(/^[^a-z0-9]+/, '').slice(0, 20);
  if (base.length < 3) base = (base + 'user').slice(0, 20);
  return base;
}

function uniqueUsername(email: string): string {
  const base = safeUsernameBase(email);
  if (!userFieldExists('username', base)) return base;
  for (let index = 1; index < 10000; index += 1) {
    const suffix = String(index);
    const candidate = base.slice(0, Math.max(3, 20 - suffix.length)) + suffix;
    if (!userFieldExists('username', candidate)) return candidate;
  }
  return 'user' + randomBytes(4).toString('hex');
}

function displayName(name: string, fallback: string): string {
  const trimmed = name.trim();
  if (trimmed.length >= 2) return trimmed.slice(0, 40);
  const cleanFallback = fallback.trim().slice(0, 40);
  return cleanFallback.length >= 2 ? cleanFallback : 'Color Lover';
}

export function resolveOAuthUser(profile: OAuthProfile): UserRow {
  const linked = findUserByOAuth(profile.provider, profile.providerId);
  if (linked) return linked;

  const email = profile.email.trim().toLowerCase();
  if (!EMAIL_RE.test(email)) throw new Error('OAuth provider returned an invalid email address.');

  let user = findUserByEmail(email);
  if (!user) {
    const username = uniqueUsername(email);
    const id = createUser({
      email,
      username,
      name: displayName(profile.name, username),
      passwordHash: hashPassword(randomBytes(32).toString('hex')),
      createdAt: new Date().toISOString(),
    });
    user = findUserById(id);
    if (!user) throw new Error('Failed to create user.');
  }

  linkOAuthAccount(profile.provider, profile.providerId, user.id);
  return user;
}
