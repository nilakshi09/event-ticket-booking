import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { createAdminSession, createUserSession, type TestSession } from '../helpers/auth';
import { disconnectDatabase, resetDatabase } from '../helpers/db';
import { daysFromNow, insertEvent } from '../helpers/events';

const app = createApp();

describe('GET /api/bookings/me', () => {
  let user: TestSession;

  beforeEach(async () => {
    await resetDatabase();
    user = await createUserSession(app);
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  async function bookAs(session: TestSession, eventId: string, tickets = 1) {
    const response = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', session.authHeader)
      .send({ tickets });
    return response.body as { id: string };
  }

  function myBookings(session: TestSession = user) {
    return request(app).get('/api/bookings/me').set('Authorization', session.authHeader);
  }

  it('returns an empty list when the user has no bookings', async () => {
    const response = await myBookings();

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  it('returns the bookings in the same shape as when they were made', async () => {
    const event = await insertEvent({ code: 'CONC-001' });
    const booked = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', user.authHeader)
      .send({ tickets: 2 });

    const response = await myBookings();

    expect(response.body).toEqual([booked.body]);
  });

  it("only returns the logged-in user's bookings", async () => {
    const otherUser = await createUserSession(app);
    const event = await insertEvent();
    const mine = await bookAs(user, event.id);
    await bookAs(otherUser, event.id);

    const response = await myBookings();

    expect(response.body.map((booking: { id: string }) => booking.id)).toEqual([mine.id]);
  });

  it('lists the newest booking first', async () => {
    const event = await insertEvent({ seatsAvailable: 10 });
    const first = await bookAs(user, event.id);
    const second = await bookAs(user, event.id);
    const third = await bookAs(user, event.id);
    // Set clearly different booking times so the order doesn't depend on timing
    await prisma.booking.update({ where: { id: first.id }, data: { bookedAt: new Date('2026-01-01T10:00:00Z') } });
    await prisma.booking.update({ where: { id: second.id }, data: { bookedAt: new Date('2026-01-03T10:00:00Z') } });
    await prisma.booking.update({ where: { id: third.id }, data: { bookedAt: new Date('2026-01-02T10:00:00Z') } });

    const response = await myBookings();

    expect(response.body.map((booking: { id: string }) => booking.id)).toEqual([
      second.id,
      third.id,
      first.id,
    ]);
  });

  describe('canCancel', () => {
    it('is true for a confirmed booking of an upcoming event', async () => {
      const event = await insertEvent();
      await bookAs(user, event.id);

      const response = await myBookings();

      expect(response.body[0]).toMatchObject({ status: 'CONFIRMED', canCancel: true });
    });

    it('is false for a cancelled booking, which is still listed', async () => {
      const event = await insertEvent();
      const booking = await bookAs(user, event.id);
      const cancelledAt = new Date();
      await prisma.booking.update({
        where: { id: booking.id },
        data: { status: 'CANCELLED', cancelledAt },
      });

      const response = await myBookings();

      expect(response.body[0]).toMatchObject({
        status: 'CANCELLED',
        cancelledAt: cancelledAt.toISOString(),
        canCancel: false,
      });
    });

    it('is false for a confirmed booking once the event has started', async () => {
      const event = await insertEvent();
      await bookAs(user, event.id);
      await prisma.event.update({
        where: { id: event.id },
        data: { startsAt: new Date(daysFromNow(-1)) },
      });

      const response = await myBookings();

      expect(response.body[0]).toMatchObject({ status: 'CONFIRMED', canCancel: false });
    });
  });

  it('keeps showing the price paid after an admin changes the ticket price', async () => {
    const admin = await createAdminSession(app);
    const event = await insertEvent({ ticketPricePaise: 49900 });
    await bookAs(user, event.id, 2);

    await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', admin.authHeader)
      .send({ ticketPricePaise: 99900 });

    const response = await myBookings();

    expect(response.body[0]).toMatchObject({ unitPricePaise: 49900, totalPricePaise: 99800 });
  });

  it('returns 401 without a token', async () => {
    const response = await request(app).get('/api/bookings/me');

    expect(response.status).toBe(401);
  });
});
