import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { createAdminSession, createUserSession, type TestSession } from '../helpers/auth';
import { disconnectDatabase, resetDatabase } from '../helpers/db';
import { daysFromNow, insertEvent } from '../helpers/events';

const app = createApp();

describe('POST /api/bookings/:id/cancel', () => {
  let user: TestSession;

  beforeEach(async () => {
    await resetDatabase();
    user = await createUserSession(app);
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  /** An event with 10 seats where the user has booked 3, leaving 7. */
  async function eventWithBooking() {
    const event = await insertEvent({ seatsAvailable: 10 });
    const booked = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', user.authHeader)
      .send({ tickets: 3 });
    return { event, bookingId: booked.body.id as string };
  }

  function cancel(bookingId: string, session: TestSession = user) {
    return request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', session.authHeader);
  }

  async function seatsOf(eventId: string) {
    return (await prisma.event.findUniqueOrThrow({ where: { id: eventId } })).seatsAvailable;
  }

  describe('when the owner cancels an upcoming booking', () => {
    it('returns 200 with the booking marked cancelled', async () => {
      const { bookingId } = await eventWithBooking();

      const response = await cancel(bookingId);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: bookingId,
        tickets: 3,
        status: 'CANCELLED',
        cancelledAt: expect.any(String),
        canCancel: false,
      });
    });

    it('returns the tickets to the seats available', async () => {
      const { event, bookingId } = await eventWithBooking();
      expect(await seatsOf(event.id)).toBe(7);

      await cancel(bookingId);

      expect(await seatsOf(event.id)).toBe(10);
    });

    it('shows the booking as cancelled in my bookings', async () => {
      const { bookingId } = await eventWithBooking();
      await cancel(bookingId);

      const mine = await request(app).get('/api/bookings/me').set('Authorization', user.authHeader);

      expect(mine.body[0]).toMatchObject({ id: bookingId, status: 'CANCELLED', canCancel: false });
    });
  });

  describe('rejected cancellations', () => {
    it("returns 403 when another user tries to cancel someone else's booking", async () => {
      const { event, bookingId } = await eventWithBooking();
      const stranger = await createUserSession(app);

      const response = await cancel(bookingId, stranger);

      expect(response.status).toBe(403);
      expect(response.body.error).toEqual({
        code: 'FORBIDDEN',
        message: 'You can only cancel your own bookings',
      });
      expect(await seatsOf(event.id)).toBe(7);
    });

    it('returns 403 for an admin too, because only the booker may cancel', async () => {
      const { bookingId } = await eventWithBooking();
      const admin = await createAdminSession(app);

      const response = await cancel(bookingId, admin);

      expect(response.status).toBe(403);
    });

    it('returns 409 BOOKING_ALREADY_CANCELLED and does not return the seats twice', async () => {
      const { event, bookingId } = await eventWithBooking();
      await cancel(bookingId);

      const response = await cancel(bookingId);

      expect(response.status).toBe(409);
      expect(response.body.error).toEqual({
        code: 'BOOKING_ALREADY_CANCELLED',
        message: 'This booking has already been cancelled',
      });
      expect(await seatsOf(event.id)).toBe(10);
    });

    it('returns 400 EVENT_ALREADY_STARTED once the event has started', async () => {
      const { event, bookingId } = await eventWithBooking();
      await prisma.event.update({ where: { id: event.id }, data: { startsAt: new Date(daysFromNow(-1)) } });

      const response = await cancel(bookingId);

      expect(response.status).toBe(400);
      expect(response.body.error).toEqual({
        code: 'EVENT_ALREADY_STARTED',
        message: 'This event has already started, so the booking can no longer be cancelled',
      });
      const stored = await prisma.booking.findUniqueOrThrow({ where: { id: bookingId } });
      expect(stored.status).toBe('CONFIRMED');
      expect(await seatsOf(event.id)).toBe(7);
    });

    it.each([
      ['does not exist', () => randomUUID()],
      ['is malformed', () => 'not-a-uuid'],
    ])('returns 404 BOOKING_NOT_FOUND when the booking id %s', async (_case, makeId) => {
      const response = await cancel(makeId());

      expect(response.status).toBe(404);
      expect(response.body.error).toEqual({
        code: 'BOOKING_NOT_FOUND',
        message: 'Booking not found',
      });
    });

    it('returns 401 without a token', async () => {
      const { bookingId } = await eventWithBooking();

      const response = await request(app).post(`/api/bookings/${bookingId}/cancel`);

      expect(response.status).toBe(401);
    });
  });

  it('returns the seats only once when the same booking is cancelled twice at the same moment', async () => {
    const { event, bookingId } = await eventWithBooking();

    const responses = await Promise.all([cancel(bookingId), cancel(bookingId), cancel(bookingId)]);

    const statuses = responses.map((response) => response.status).sort();
    expect(statuses).toEqual([200, 409, 409]);
    expect(await seatsOf(event.id)).toBe(10);
  });
});
