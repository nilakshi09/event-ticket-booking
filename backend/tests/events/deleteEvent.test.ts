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

  // Blocking deletion when the event has confirmed bookings is tested with the bookings feature.
});
