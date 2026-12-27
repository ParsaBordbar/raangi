import { randomBytes, timingSafeEqual } from 'node:crypto';
import type { Request, Response } from 'express';
import { config } from '../configs/config.js';
import { logger } from '../logger.js';
import type { OAuthProvider } from '../models/oauth.model.js';
import {
  buildAuthorizeUrl,
  exchangeCode,
  isOAuthConfigured,
  resolveOAuthUser,
} from '../services/oauth.service.js';
import { startSession } from '../services/session.service.js';
import { getCookie } from '../utils/cookies.util.js';

const PROVIDER_LABELS: Record<OAuthProvider, string> = {
  google: 'Google',
  github: 'GitHub',
};

function clientUrl(path: string): string {
  return config.oauth.clientUrl.replace(/\/+$/, '') + path;
}

function authErrorUrl(message: string): string {
  return clientUrl('/auth?oauth_error=' + encodeURIComponent(message));
}

function safeNext(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  if (!raw.startsWith('/') || raw.startsWith('//')) return null;
  if (raw.startsWith('/auth')) return null;
  return raw;
}

function sameState(cookieState: string, queryState: string): boolean {
  const a = Buffer.from(cookieState);
  const b = Buffer.from(queryState);
  return a.length === b.length && timingSafeEqual(a, b);
}

function startOAuth(req: Request, res: Response, provider: OAuthProvider): void {
  const label = PROVIDER_LABELS[provider];
  if (!isOAuthConfigured(provider)) {
    res.redirect(authErrorUrl(label + ' sign-in is not configured.'));
    return;
  }

  const state = randomBytes(24).toString('hex');
  const next = safeNext(req.query.next);

  res.cookie(config.oauth.stateCookie, state, {
    ...config.oauth.cookieBase,
    maxAge: config.oauth.stateTtlMs,
  });
  if (next) {
    res.cookie(config.oauth.nextCookie, next, {
      ...config.oauth.cookieBase,
      maxAge: config.oauth.stateTtlMs,
    });
  } else {
    res.clearCookie(config.oauth.nextCookie, config.oauth.cookieBase);
  }

  res.redirect(buildAuthorizeUrl(provider, state));
}

async function finishOAuth(req: Request, res: Response, provider: OAuthProvider): Promise<void> {
  const label = PROVIDER_LABELS[provider];
  const stateCookie = getCookie(req.headers.cookie, config.oauth.stateCookie);
  const next = safeNext(getCookie(req.headers.cookie, config.oauth.nextCookie));

  res.clearCookie(config.oauth.stateCookie, config.oauth.cookieBase);
  res.clearCookie(config.oauth.nextCookie, config.oauth.cookieBase);

  if (typeof req.query.error === 'string' && req.query.error) {
    res.redirect(authErrorUrl('Sign-in was cancelled.'));
    return;
  }

  const queryState = typeof req.query.state === 'string' ? req.query.state : '';
  if (!stateCookie || !queryState || !sameState(stateCookie, queryState)) {
    res.redirect(authErrorUrl('Sign-in link expired. Please try again.'));
    return;
  }

  if (!isOAuthConfigured(provider)) {
    res.redirect(authErrorUrl(label + ' sign-in is not configured.'));
    return;
  }

  const code = typeof req.query.code === 'string' ? req.query.code : '';
  if (!code) {
    res.redirect(authErrorUrl('Sign-in was cancelled.'));
    return;
  }

  try {
    const profile = await exchangeCode(provider, code);
    const user = resolveOAuthUser(profile);
    startSession(res, user);
    res.redirect(clientUrl(next ?? '/u/' + encodeURIComponent(user.username)));
  } catch (error) {
    logger.error('[oauth:' + provider + '] Sign-in failed', error);
    res.redirect(authErrorUrl('Could not sign in with ' + label + '. Please try again.'));
  }
}

export function startGoogle(req: Request, res: Response): void {
  startOAuth(req, res, 'google');
}

export function googleCallback(req: Request, res: Response): Promise<void> {
  return finishOAuth(req, res, 'google');
}

export function startGithub(req: Request, res: Response): void {
  startOAuth(req, res, 'github');
}

export function githubCallback(req: Request, res: Response): Promise<void> {
  return finishOAuth(req, res, 'github');
}
