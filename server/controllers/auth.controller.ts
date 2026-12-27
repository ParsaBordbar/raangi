import type { Request, Response } from 'express';
import { config } from '../configs/config.js';
import { deleteSession } from '../models/session.model.js';
import {
  createUser,
  findUserByEmail,
  findUserById,
  profileFor,
  userFieldExists,
} from '../models/user.model.js';
import { startSession } from '../services/session.service.js';
import { fail } from '../utils/errors.js';
import { hashPassword, verifyPassword } from '../utils/password.util.js';
import { requiredString } from '../utils/validation.js';

export function me(req: Request, res: Response): void {
  res.json({ user: req.user ? profileFor(req.user, true) : null });
}

export function register(req: Request, res: Response): void {
  const { password } = req.body;
  const name = requiredString(req.body.name, 'name', 2, 40);
  const username = requiredString(req.body.username, 'username', 3, 20).toLowerCase();
  const email = requiredString(req.body.email, 'email', 3, 254).toLowerCase();

  if (!/^[a-z0-9][a-z0-9_.]{2,19}$/.test(username)) fail(422, 'Invalid username.', 'username');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail(422, 'Invalid email.', 'email');
  if (typeof password !== 'string' || password.length < 8 || password.length > 1024) {
    fail(422, 'Use 8–1024 characters.', 'password');
  }

  const fields: Array<['username' | 'email', string]> = [
    ['username', username],
    ['email', email],
  ];
  for (const [field, value] of fields) {
    if (userFieldExists(field, value)) fail(409, 'Already in use.', field);
  }

  const id = createUser({
    email,
    username,
    name,
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString(),
  });
  const user = findUserById(id);
  if (!user) throw new Error('Failed to load created user.');

  res.status(201).json(startSession(res, user));
}

export function login(req: Request, res: Response): void {
  const email = requiredString(req.body.email, 'email', 1, 254);
  const user = findUserByEmail(email);

  if (
    !user ||
    typeof req.body.password !== 'string' ||
    !verifyPassword(req.body.password, user.password_hash)
  ) {
    fail(401, 'Email or password is incorrect.');
  }

  res.json(startSession(res, user));
}

export function logout(req: Request, res: Response): void {
  if (req.tokenHash) deleteSession(req.tokenHash);
  res.clearCookie(config.cookie.name, config.cookie.base).json({ ok: true });
}
