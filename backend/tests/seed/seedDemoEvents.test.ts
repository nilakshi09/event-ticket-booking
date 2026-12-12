import { prisma } from '../../src/lib/prisma';
import { DEMO_EVENTS, seedDemoEvents } from '../../src/seed/seedDemoEvents';
import { disconnectDatabase, resetDatabase } from '../helpers/db';

describe('seedDemoEvents', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it('creates every demo event, all in the future', async () => {
    await seedDemoEvents(prisma);

    const events = await prisma.event.findMany();
    expect(events).toHaveLength(DEMO_EVENTS.length);
    expect(events.every((event) => event.startsAt > new Date())).toBe(true);
  });

  it('covers every category, at least one free event and one nearly sold out', async () => {
    await seedDemoEvents(prisma);

    const events = await prisma.event.findMany();
    expect(new Set(events.map((event) => event.category))).toEqual(
      new Set(['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE', 'OTHER']),
    );
    expect(events.some((event) => event.ticketPricePaise === 0)).toBe(true);
    expect(events.some((event) => event.seatsAvailable > 0 && event.seatsAvailable <= 10)).toBe(true);
  });

  it('is safe to run twice: no duplicates, and existing seat counts are left alone', async () => {
    await seedDemoEvents(prisma);
    const first = await prisma.event.findFirstOrThrow();
    await prisma.event.update({ where: { id: first.id }, data: { seatsAvailable: 1 } });

    await seedDemoEvents(prisma);

    expect(await prisma.event.count()).toBe(DEMO_EVENTS.length);
    const again = await prisma.event.findUniqueOrThrow({ where: { id: first.id } });
    expect(again.seatsAvailable).toBe(1);
  });
});
