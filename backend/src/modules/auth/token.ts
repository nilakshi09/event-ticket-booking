import jwt, { type SignOptions } from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../../config/env';
import { Role } from '../../generated/prisma/client';

export interface TokenPayload {
  sub: string; // user id
  role: Role;
}

/** A correctly signed token must still carry the claims the app relies on. */
const tokenPayloadSchema = z.object({
  sub: z.string().min(1),
  role: z.enum(Role),
});

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'],
  });
}

/**
 * Returns the token's payload if it is genuine, unexpired and well-formed; otherwise null.
 * Callers don't need to know why a token was rejected, only that it was.
 */
export function verifyToken(token: string): TokenPayload | null {
  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    const parsed = tokenPayloadSchema.safeParse(decoded);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
