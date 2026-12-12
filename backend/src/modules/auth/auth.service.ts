import { ConflictError, UnauthorizedError } from '../../errors/AppError';
import type { PrismaClient, User } from '../../generated/prisma/client';
import { isUniqueConstraintViolation } from '../../lib/prismaErrors';
import type { LoginInput, RegisterInput } from './auth.schemas';
import { hashPassword, verifyPassword } from './password';
import { signToken } from './token';

/** The user fields that are safe to send to clients. */
export type PublicUser = Pick<User, 'id' | 'name' | 'email' | 'role'>;

export interface AuthResult {
  token: string;
  user: PublicUser;
}

export class AuthService {
  constructor(private readonly prisma: PrismaClient) {}

  async register(input: RegisterInput): Promise<AuthResult> {
    const passwordHash = await hashPassword(input.password);

    try {
      const user = await this.prisma.user.create({
        data: { name: input.name, email: input.email, passwordHash },
      });
      return this.buildAuthResult(user);
    } catch (error) {
      if (isUniqueConstraintViolation(error)) {
        throw new ConflictError('EMAIL_TAKEN', 'An account with this email already exists');
      }
      throw error;
    }
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const user = await this.prisma.user.findUnique({ where: { email: input.email } });

    // Always run the comparison, even for an unknown email, so both failure cases look identical
    const passwordMatches = await verifyPassword(input.password, user?.passwordHash ?? null);

    if (!user || !passwordMatches) {
      throw new UnauthorizedError('INVALID_CREDENTIALS', 'Invalid email or password');
    }

    return this.buildAuthResult(user);
  }

  private buildAuthResult(user: User): AuthResult {
    return {
      token: signToken({ sub: user.id, role: user.role }),
      user: toPublicUser(user),
    };
  }
}

function toPublicUser({ id, name, email, role }: User): PublicUser {
  return { id, name, email, role };
}
