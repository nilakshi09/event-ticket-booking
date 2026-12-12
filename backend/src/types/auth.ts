import type { Role } from '../generated/prisma/client';

/** The logged-in user, as known from their token. Attached to the request by requireAuth. */
export interface AuthUser {
  id: string;
  role: Role;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}
