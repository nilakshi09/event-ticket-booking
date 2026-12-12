import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { createUserSession, type TestSession } from '../helpers/auth';
import { disconnectDatabase, resetDatabase } from '../helpers/db';
import { insertEvent } from '../helpers/events';

const app = createApp();

describe('POST /api/events/:id/book', () => {
  let user: TestSession;

  beforeEach(async () => {
    await resetDatabase();
    user = await createUserSession(app);
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  function book(eventId: string, body: Record<string, unknown>, authHeader = user.authHeader) {
    return request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', authHeader)
      .send(body);
  }

  it('books tickets and returns the booking with 201', async () => {
    const event = await insertEvent({ code: 'CONC-001', ticketPricePaise: 49900, seatsAvailable: 100 });

    const response = await book(event.id, { tickets: 2 });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      id: expect.any(String),
      eventId: event.id,
      tickets: 2,
      unitPricePaise: 49900,
      totalPricePaise: 99800,
      status: 'CONFIRMED',
      bookedAt: expect.any(String),
      cancelledAt: null,
      canCancel: true,
      event: {
        id: event.id,
        code: 'CONC-001',
        name: event.name,
        venue: event.venue,
        startsAt: event.startsAt.toISOString(),
      },
    });
    expect(new Date(response.body.bookedAt).toISOString()).toBe(response.body.bookedAt);
  });

  it('reduces the seats available by the number of tickets', async () => {
    const event = await insertEvent({ seatsAvailable: 100 });

    await book(event.id, { tickets: 3 });

    const updated = await request(app)
      .get(`/api/events/${event.id}`)
      .set('Authorization', user.authHeader);
    expect(updated.body.seatsAvailable).toBe(97);
  });

  it('stores the booking against the user who made it', async () => {
    const event = await insertEvent();

    const response = await book(event.id, { tickets: 1 });

    const stored = await prisma.booking.findUnique({ where: { id: response.body.id } });
    expect(stored).toMatchObject({
      userId: user.userId,
      eventId: event.id,
      tickets: 1,
      status: 'CONFIRMED',
    });
  });

  it('can book every remaining seat, leaving the event sold out', async () => {
    const event = await insertEvent({ seatsAvailable: 4 });

    const response = await book(event.id, { tickets: 4 });

    expect(response.status).toBe(201);
    const stored = await prisma.event.findUnique({ where: { id: event.id } });
    expect(stored?.seatsAvailable).toBe(0);
  });

  it('records a free booking with a total of 0', async () => {
    const event = await insertEvent({ ticketPricePaise: 0 });

    const response = await book(event.id, { tickets: 5 });

    expect(response.status).toBe(201);
    expect(response.body.totalPricePaise).toBe(0);
  });

  it('returns 401 without a token', async () => {
    const event = await insertEvent();

    const response = await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });

    expect(response.status).toBe(401);
  });
});
