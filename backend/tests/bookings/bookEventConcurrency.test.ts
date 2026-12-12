import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { createUserSession, type TestSession } from '../helpers/auth';
import { disconnectDatabase, resetDatabase } from '../helpers/db';
import { insertEvent } from '../helpers/events';

const app = createApp();

/**
 * Real parallel requests against a real database: the situation where several people
 * press "Book" on the last few seats at the same moment.
 */
describe('POST /api/events/:id/book - concurrent bookings', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  async function createUsers(count: number): Promise<TestSession[]> {
    const users: TestSession[] = [];
    for (let i = 0; i < count; i += 1) {
      users.push(await createUserSession(app));
    }
    return users;
  }

  function bookAllAtOnce(eventId: string, users: TestSession[], tickets: number) {
    return Promise.all(
      users.map((user) =>
        request(app)
          .post(`/api/events/${eventId}/book`)
          .set('Authorization', user.authHeader)
          .send({ tickets }),
      ),
    );
  }

  function countStatuses(responses: Array<{ status: number }>) {
    return responses.reduce<Record<number, number>>((counts, { status }) => {
      counts[status] = (counts[status] ?? 0) + 1;
      return counts;
    }, {});
  }

  it('never sells more seats than exist when many users book the last seats at once', async () => {
    const event = await insertEvent({ seatsAvailable: 5 });
    const users = await createUsers(10);

    const responses = await bookAllAtOnce(event.id, users, 1);

    // Exactly 5 succeed, the rest are told clearly there are no seats; nothing crashes
    expect(countStatuses(responses)).toEqual({ 201: 5, 409: 5 });
    responses
      .filter((response) => response.status === 409)
      .forEach((response) => expect(response.body.error.code).toBe('NOT_ENOUGH_SEATS'));

    const stored = await prisma.event.findUnique({ where: { id: event.id } });
    expect(stored?.seatsAvailable).toBe(0);
    expect(await prisma.booking.count({ where: { eventId: event.id } })).toBe(5);
  });

  it('keeps seats and bookings consistent when parallel requests ask for several tickets', async () => {
    const event = await insertEvent({ seatsAvailable: 5 });
    const users = await createUsers(3);

    const responses = await bookAllAtOnce(event.id, users, 2);

    expect(countStatuses(responses)).toEqual({ 201: 2, 409: 1 });

    const stored = await prisma.event.findUnique({ where: { id: event.id } });
    const ticketsSold = await prisma.booking.aggregate({
      where: { eventId: event.id },
      _sum: { tickets: true },
    });
    expect(stored?.seatsAvailable).toBe(1);
    expect(ticketsSold._sum.tickets).toBe(4);
  });
});
