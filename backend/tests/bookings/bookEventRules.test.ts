import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { createUserSession, type TestSession } from '../helpers/auth';
import { disconnectDatabase, resetDatabase } from '../helpers/db';
import { daysFromNow, insertEvent } from '../helpers/events';

const app = createApp();

describe('POST /api/events/:id/book - business rules', () => {
  let user: TestSession;

  beforeEach(async () => {
    await resetDatabase();
    user = await createUserSession(app);
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  function book(eventId: string, body: Record<string, unknown>) {
    return request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', user.authHeader)
      .send(body);
  }

  /** A rejected booking must leave no trace: same seats, no booking row. */
  async function expectNothingChanged(eventId: string, seatsBefore: number) {
    const event = await prisma.event.findUnique({ where: { id: eventId } });
    expect(event?.seatsAvailable).toBe(seatsBefore);
    expect(await prisma.booking.count()).toBe(0);
  }

  describe('ticket count', () => {
    it.each([
      ['missing', {}],
      ['zero', { tickets: 0 }],
      ['negative', { tickets: -2 }],
      ['not a whole number', { tickets: 2.5 }],
      ['a string', { tickets: '2' }],
    ])('returns 400 when tickets is %s, and changes nothing', async (_case, body) => {
      const event = await insertEvent({ seatsAvailable: 10 });

      const response = await book(event.id, body);

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.details).toEqual([
        { field: 'tickets', message: 'Tickets must be a whole number, at least 1' },
      ]);
      await expectNothingChanged(event.id, 10);
    });

    it('returns 409 NOT_ENOUGH_SEATS when asking for more tickets than are left', async () => {
      const event = await insertEvent({ seatsAvailable: 3 });

      const response = await book(event.id, { tickets: 4 });

      expect(response.status).toBe(409);
      expect(response.body.error).toEqual({
        code: 'NOT_ENOUGH_SEATS',
        message: 'Only 3 seats left for this event',
      });
      await expectNothingChanged(event.id, 3);
    });

    it('uses the singular when exactly one seat is left', async () => {
      const event = await insertEvent({ seatsAvailable: 1 });

      const response = await book(event.id, { tickets: 2 });

      expect(response.body.error.message).toBe('Only 1 seat left for this event');
    });

    it('returns 409 NOT_ENOUGH_SEATS saying the event is sold out when no seats are left', async () => {
      const event = await insertEvent({ seatsAvailable: 0 });

      const response = await book(event.id, { tickets: 1 });

      expect(response.status).toBe(409);
      expect(response.body.error).toEqual({
        code: 'NOT_ENOUGH_SEATS',
        message: 'This event is sold out',
      });
      await expectNothingChanged(event.id, 0);
    });
  });

  describe('event state', () => {
    it('returns 400 EVENT_ALREADY_STARTED for an event that has already started', async () => {
      const event = await insertEvent({ startsAt: daysFromNow(-1), seatsAvailable: 50 });

      const response = await book(event.id, { tickets: 1 });

      expect(response.status).toBe(400);
      expect(response.body.error).toEqual({
        code: 'EVENT_ALREADY_STARTED',
        message: 'This event has already started and can no longer be booked',
      });
      await expectNothingChanged(event.id, 50);
    });

    it('returns 404 EVENT_NOT_FOUND for an event that does not exist', async () => {
      const response = await book(randomUUID(), { tickets: 1 });

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('EVENT_NOT_FOUND');
    });

    it('returns 404 EVENT_NOT_FOUND for a malformed event id', async () => {
      const response = await book('not-a-uuid', { tickets: 1 });

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('EVENT_NOT_FOUND');
    });
  });
});
