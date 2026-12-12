import type { RequestHandler } from 'express';
import { ForbiddenError, UnauthorizedError } from '../errors/AppError';
import { Role } from '../generated/prisma/client';
import '../types/auth';

/**
 * Allows only admins. Meant to run after requireAuth; if it ever runs without it
 * (no req.user), it fails closed with 401 instead of letting the request through.
 */
export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (!req.user) {
    throw new UnauthorizedError('AUTH_REQUIRED', 'Please log in to continue');
  }

  if (req.user.role !== Role.ADMIN) {
    throw new ForbiddenError();
  }

  next();
};
