import { prisma } from '../../src/lib/prisma';

/**
 * Empties every application table in the test database so each test starts clean.
 * Uses TRUNCATE ... CASCADE and leaves Prisma's migration history table alone.
 */
export async function resetDatabase(): Promise<void> {
  const tables = await prisma.$queryRaw<Array<{ tablename: string }>>`
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'
  `;

  if (tables.length === 0) return;

  const tableList = tables.map(({ tablename }) => `"public"."${tablename}"`).join(', ');
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${tableList} RESTART IDENTITY CASCADE;`);
}

export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect();
}
