import type { Request, RequestHandler } from 'express';
import { UnauthorizedError } from '../errors/AppError';
import { verifyToken } from '../modules/auth/token';
import type { AuthUser } from '../types/auth';

const BEARER_PREFIX = 'Bearer ';

/**
 * Lets the request through only if it carries a valid "Authorization: Bearer <jwt>" header,
 * and makes the logged-in user available as req.user.
 */
export const requireAuth: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;

  if (!header?.startsWith(BEARER_PREFIX)) {
    throw new UnauthorizedError('AUTH_REQUIRED', 'Please log in to continue');
  }

  const payload = verifyToken(header.slice(BEARER_PREFIX.length).trim());

  if (!payload) {
    throw new UnauthorizedError(
      'INVALID_TOKEN',
      'Your session is invalid or has expired. Please log in again',
    );
  }

  req.user = { id: payload.sub, role: payload.role };
  next();
};

/**
 * The logged-in user on a route protected by requireAuth.
 * Fails loudly if a route forgot requireAuth, instead of silently trusting a missing user.
 */
export function currentUser(req: Request): AuthUser {
  if (!req.user) {
    throw new Error('currentUser() was called on a route without requireAuth');
  }
  return req.user;
}
