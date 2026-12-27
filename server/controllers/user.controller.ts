import type { Request, Response } from 'express';
import { requireUser } from '../middlewares/session.middleware.js';
import { listColorsByCreator } from '../models/color.model.js';
import { listPalettesByCreator } from '../models/palette.model.js';
import {
  findUserById,
  findUserByUsername,
  profileFor,
  updateUserProfile,
} from '../models/user.model.js';
import { fail } from '../utils/errors.js';
import { requiredString } from '../utils/validation.js';

export function updateMe(req: Request, res: Response): void {
  const userId = requireUser(req);
  const name = requiredString(req.body.name, 'name', 2, 40);
  const bio = requiredString(req.body.bio, 'bio', 0, 500);

  updateUserProfile(userId, name, bio);
  const updated = findUserById(userId);
  if (!updated) fail(404, 'Profile not found.');

  res.json({ user: profileFor(updated, true) });
}

export function getProfile(req: Request, res: Response): void {
  const user = findUserByUsername(String(req.params.username));
  if (!user) fail(404, 'Profile not found.');

  const viewerId = req.user?.id ?? null;
  res.json({
    user: profileFor(user),
    colors: listColorsByCreator(viewerId, user.id),
    palettes: listPalettesByCreator(viewerId, user.id),
  });
}
