import type { RequestHandler } from 'express';
import { UnauthorizedError } from '../errors/AppError';
import { verifyToken } from '../modules/auth/token';
import '../types/auth';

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
