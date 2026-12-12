import { Prisma } from '../generated/prisma/client';

/**
 * True when a write failed because it would break a unique constraint (Prisma code P2002).
 * Relying on the database constraint, rather than checking first, avoids race conditions.
 */
export function isUniqueConstraintViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}
