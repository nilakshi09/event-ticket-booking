import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { createAdminSession, createUserSession, type TestSession } from '../helpers/auth';
import { disconnectDatabase, resetDatabase } from '../helpers/db';
import { insertEvent } from '../helpers/events';

const app = createApp();

describe('DELETE /api/events/:id', () => {
  let admin: TestSession;

  beforeEach(async () => {
    await resetDatabase();
    admin = await createAdminSession(app);
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  function deleteEvent(id: string, authHeader = admin.authHeader) {
    return request(app).delete(`/api/events/${id}`).set('Authorization', authHeader);
  }

  it('lets an admin delete an event, returning 204 with no body', async () => {
    const event = await insertEvent();

    const response = await deleteEvent(event.id);

    expect(response.status).toBe(204);
    expect(response.text).toBe('');
  });

  it('removes the event, so it can no longer be fetched', async () => {
    const event = await insertEvent();

    await deleteEvent(event.id);

    const fetched = await request(app)
      .get(`/api/events/${event.id}`)
      .set('Authorization', admin.authHeader);
    expect(fetched.status).toBe(404);
    expect(await prisma.event.count()).toBe(0);
  });

  it('only deletes the requested event', async () => {
    const toDelete = await insertEvent();
    const toKeep = await insertEvent();

    await deleteEvent(toDelete.id);

    const remaining = await prisma.event.findMany();
    expect(remaining.map((event) => event.id)).toEqual([toKeep.id]);
  });

  it('returns 404 for an event that does not exist', async () => {
    const response = await deleteEvent(randomUUID());

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('EVENT_NOT_FOUND');
  });

  it('returns 403 for a regular user and keeps the event', async () => {
    const user = await createUserSession(app);
    const event = await insertEvent();

    const response = await deleteEvent(event.id, user.authHeader);

    expect(response.status).toBe(403);
    expect(await prisma.event.count()).toBe(1);
  });

  it('returns 401 without a token', async () => {
    const event = await insertEvent();

    const response = await request(app).delete(`/api/events/${event.id}`);

    expect(response.status).toBe(401);
  });

  describe('events with bookings', () => {
    async function bookAs(session: TestSession, eventId: string) {
      const response = await request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', session.authHeader)
        .send({ tickets: 1 });
      return response.body.id as string;
    }

    function cancelAs(session: TestSession, bookingId: string) {
      return request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', session.authHeader);
    }

    it('returns 409 EVENT_HAS_BOOKINGS when the event has confirmed bookings, and keeps everything', async () => {
      const user = await createUserSession(app);
      const event = await insertEvent();
      await bookAs(user, event.id);

      const response = await deleteEvent(event.id);

      expect(response.status).toBe(409);
      expect(response.body.error).toEqual({
        code: 'EVENT_HAS_BOOKINGS',
        message: "This event has confirmed bookings and can't be deleted. Cancel them first",
      });
      expect(await prisma.event.count()).toBe(1);
      expect(await prisma.booking.count()).toBe(1);
    });

    it('deletes an event whose bookings were all cancelled, along with those bookings', async () => {
      const user = await createUserSession(app);
      const event = await insertEvent();
      await cancelAs(user, await bookAs(user, event.id));
      await cancelAs(user, await bookAs(user, event.id));

      const response = await deleteEvent(event.id);

      expect(response.status).toBe(204);
      expect(await prisma.event.count()).toBe(0);
      expect(await prisma.booking.count()).toBe(0);
    });

    it('is blocked by a single confirmed booking even when others were cancelled', async () => {
      const user = await createUserSession(app);
      const event = await insertEvent();
      await cancelAs(user, await bookAs(user, event.id));
      await bookAs(user, event.id);

      const response = await deleteEvent(event.id);

      expect(response.status).toBe(409);
      expect(await prisma.event.count()).toBe(1);
      expect(await prisma.booking.count()).toBe(2);
    });

    it("doesn't touch other events' bookings", async () => {
      const user = await createUserSession(app);
      const toDelete = await insertEvent();
      const other = await insertEvent();
      await cancelAs(user, await bookAs(user, toDelete.id));
      await bookAs(user, other.id);

      await deleteEvent(toDelete.id);

      const remaining = await prisma.booking.findMany();
      expect(remaining.map((booking) => booking.eventId)).toEqual([other.id]);
    });
  });
});
