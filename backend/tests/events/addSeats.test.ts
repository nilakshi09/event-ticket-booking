import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { createAdminSession, createUserSession, type TestSession } from '../helpers/auth';
import { disconnectDatabase, resetDatabase } from '../helpers/db';
import { insertEvent } from '../helpers/events';

const app = createApp();

describe('POST /api/events/:id/add-seats', () => {
  let admin: TestSession;

  beforeEach(async () => {
    await resetDatabase();
    admin = await createAdminSession(app);
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  function addSeats(eventId: string, body: Record<string, unknown>, session = admin) {
    return request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', session.authHeader)
      .send(body);
  }

  async function seatsOf(eventId: string) {
    return (await prisma.event.findUniqueOrThrow({ where: { id: eventId } })).seatsAvailable;
  }

  it('lets an admin add seats and returns the updated event', async () => {
    const event = await insertEvent({ code: 'CONC-001', seatsAvailable: 100 });

    const response = await addSeats(event.id, { seats: 50 });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ id: event.id, code: 'CONC-001', seatsAvailable: 150 });
    expect(await seatsOf(event.id)).toBe(150);
  });

  it('reopens a sold-out event for booking', async () => {
    const user = await createUserSession(app);
    const event = await insertEvent({ seatsAvailable: 0 });

    await addSeats(event.id, { seats: 2 });
    const booking = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', user.authHeader)
      .send({ tickets: 2 });

    expect(booking.status).toBe(201);
    expect(await seatsOf(event.id)).toBe(0);
  });

  it.each([
    ['missing', {}],
    ['zero', { seats: 0 }],
    ['negative', { seats: -5 }],
    ['not a whole number', { seats: 2.5 }],
    ['a string', { seats: '50' }],
  ])('returns 400 when seats is %s, and changes nothing', async (_case, body) => {
    const event = await insertEvent({ seatsAvailable: 100 });

    const response = await addSeats(event.id, body);

    expect(response.status).toBe(400);
    expect(response.body.error.details).toEqual([
      { field: 'seats', message: 'Seats must be a whole number, at least 1' },
    ]);
    expect(await seatsOf(event.id)).toBe(100);
  });

  it('returns 404 for an event that does not exist', async () => {
    const response = await addSeats(randomUUID(), { seats: 10 });

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('EVENT_NOT_FOUND');
  });

  it('returns 403 for a regular user and changes nothing', async () => {
    const user = await createUserSession(app);
    const event = await insertEvent({ seatsAvailable: 100 });

    const response = await addSeats(event.id, { seats: 10 }, user);

    expect(response.status).toBe(403);
    expect(await seatsOf(event.id)).toBe(100);
  });

  it('returns 401 without a token', async () => {
    const event = await insertEvent();

    const response = await request(app).post(`/api/events/${event.id}/add-seats`).send({ seats: 10 });

    expect(response.status).toBe(401);
  });

  it('keeps the count right when seats are added while people are booking', async () => {
    const event = await insertEvent({ seatsAvailable: 5 });
    const users: TestSession[] = [];
    for (let i = 0; i < 5; i += 1) users.push(await createUserSession(app));

    const bookings = users.map((user) =>
      request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', user.authHeader)
        .send({ tickets: 1 }),
    );
    const responses = await Promise.all([...bookings, addSeats(event.id, { seats: 10 })]);

    expect(responses.every((response) => response.status < 300)).toBe(true);
    // 5 + 10 added - 5 booked, whatever order the requests ran in
    expect(await seatsOf(event.id)).toBe(10);
  });
});
