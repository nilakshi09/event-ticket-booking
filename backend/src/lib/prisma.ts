import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';

/**
 * Single shared Prisma client for the whole app.
 * Prisma 7 connects through a driver adapter; for Postgres that is @prisma/adapter-pg.
 */
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });

export const prisma = new PrismaClient({ adapter });
