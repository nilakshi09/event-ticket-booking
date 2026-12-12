import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';

/**
 * Prisma 7 connects through a driver adapter; for Postgres that is @prisma/adapter-pg.
 * The factory lets scripts (like the seed) create a client after loading their own config.
 */
export function createPrismaClient(connectionString = process.env.DATABASE_URL): PrismaClient {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

/** Single shared Prisma client for the whole app. */
export const prisma = createPrismaClient();
