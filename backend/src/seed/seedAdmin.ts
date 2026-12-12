import { Role, type PrismaClient, type User } from '../generated/prisma/client';
import { registerSchema } from '../modules/auth/auth.schemas';
import { hashPassword } from '../modules/auth/password';

export interface AdminSeedInput {
  name: string;
  email: string;
  password: string;
}

/**
 * Creates the admin account, or brings an existing account with that email in line with
 * the given details (admin role, name and password). Safe to run any number of times.
 *
 * Input goes through the same rules as sign-up, so a typo in .env can't create an
 * admin with an invalid email or a weak password.
 */
export async function seedAdmin(prisma: PrismaClient, input: AdminSeedInput): Promise<User> {
  const { name, email, password } = registerSchema.parse(input);
  const passwordHash = await hashPassword(password);

  return prisma.user.upsert({
    where: { email },
    create: { name, email, passwordHash, role: Role.ADMIN },
    update: { name, passwordHash, role: Role.ADMIN },
  });
}
