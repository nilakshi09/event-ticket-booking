import { config as loadEnv } from 'dotenv';
import { createPrismaClient } from '../src/lib/prisma';
import { seedAdmin } from '../src/seed/seedAdmin';

/**
 * Seeds the admin account from .env (ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD).
 * Run with: npm run seed
 */
async function main(): Promise<void> {
  loadEnv({ quiet: true });

  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error('Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD in .env before seeding.');
  }

  const prisma = createPrismaClient(process.env.DATABASE_URL);
  try {
    const admin = await seedAdmin(prisma, {
      name: ADMIN_NAME,
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
    });
    console.log(`Admin ready: ${admin.email}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
