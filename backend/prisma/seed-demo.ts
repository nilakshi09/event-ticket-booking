import { config as loadEnv } from 'dotenv';
import { createPrismaClient } from '../src/lib/prisma';
import { DEMO_EVENTS, seedDemoEvents } from '../src/seed/seedDemoEvents';

/**
 * Adds sample events for trying the app locally. Run with: npm run seed:demo
 * Safe to run again: events that already exist are left untouched.
 */
async function main(): Promise<void> {
  loadEnv({ quiet: true });
  const prisma = createPrismaClient(process.env.DATABASE_URL);
  try {
    await seedDemoEvents(prisma);
    console.log(`Demo events ready (${DEMO_EVENTS.length} events)`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
