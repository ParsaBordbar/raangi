import type { Response } from 'express';
import { config } from '../configs/config.js';
import { createSession } from '../models/session.model.js';
import { profileFor, type UserProfile, type UserRow } from '../models/user.model.js';

export function startSession(res: Response, user: UserRow): { user: UserProfile } {
  const token = createSession(user.id);
  res.cookie(config.cookie.name, token, {
    ...config.cookie.base,
    maxAge: config.cookie.maxAge,
  });
  return { user: profileFor(user, true) };
}
