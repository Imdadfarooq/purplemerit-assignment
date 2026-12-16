import type { NextFunction, Request, Response } from 'express';
import { store } from '../db/store.js';
import type { User } from '../db/types.js';
import { unauthorized } from '../lib/errors.js';
import { verifyAccessToken } from '../lib/tokens.js';

export interface AuthedRequest extends Request {
  user: User;
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ') ? header.slice(7) : null;
  const userId = token ? verifyAccessToken(token) : null;
  const user = userId ? store.db.users.find((u) => u.id === userId) : undefined;
  if (!user) return next(unauthorized());
  (req as unknown as AuthedRequest).user = user;
  next();
}

/** Reads the user attached by `requireAuth`. */
export const userOf = (req: Request): User => (req as unknown as AuthedRequest).user;
