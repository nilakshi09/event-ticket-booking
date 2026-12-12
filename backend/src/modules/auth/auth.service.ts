import type { PrismaClient, User } from '../../generated/prisma/client';
import { hashPassword } from './password';
import { signToken } from './token';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

/** The user fields that are safe to send to clients. */
export type PublicUser = Pick<User, 'id' | 'name' | 'email' | 'role'>;

export interface AuthResult {
  token: string;
  user: PublicUser;
}

export class AuthService {
  constructor(private readonly prisma: PrismaClient) {}

  async register(input: RegisterInput): Promise<AuthResult> {
    const user = await this.prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash: await hashPassword(input.password),
      },
    });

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
