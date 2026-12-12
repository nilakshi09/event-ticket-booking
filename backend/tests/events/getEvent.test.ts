import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { createApp } from '../../src/app';
import { createUserSession, type TestSession } from '../helpers/auth';
import { disconnectDatabase, resetDatabase } from '../helpers/db';
import { daysFromNow, insertEvent } from '../helpers/events';

const app = createApp();

describe('GET /api/events/:id', () => {
  let user: TestSession;

  beforeEach(async () => {
    await resetDatabase();
    user = await createUserSession(app);
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  function getEvent(id: string) {
    return request(app).get(`/api/events/${id}`).set('Authorization', user.authHeader);
  }

  it('returns the event to any logged-in user', async () => {
    const event = await insertEvent({ code: 'CONC-001', seatsAvailable: 42 });

    const response = await getEvent(event.id);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      id: event.id,
      code: 'CONC-001',
      name: event.name,
      venue: event.venue,
      category: event.category,
      startsAt: event.startsAt.toISOString(),
      ticketPricePaise: event.ticketPricePaise,
      seatsAvailable: 42,
    });
  });

  it('also returns events that have already started, so booking history can show them', async () => {
    const pastEvent = await insertEvent({ startsAt: daysFromNow(-3) });

    const response = await getEvent(pastEvent.id);

    expect(response.status).toBe(200);
    expect(response.body.id).toBe(pastEvent.id);
  });

  it('returns 404 EVENT_NOT_FOUND for an id that does not exist', async () => {
    const response = await getEvent(randomUUID());

    expect(response.status).toBe(404);
    expect(response.body.error).toEqual({
      code: 'EVENT_NOT_FOUND',
      message: 'Event not found',
    });
  });

  it('returns 404 for an id that is not even a valid uuid', async () => {
    const response = await getEvent('not-a-uuid');

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('EVENT_NOT_FOUND');
  });

  it('returns 401 without a token', async () => {
    const event = await insertEvent();

    const response = await request(app).get(`/api/events/${event.id}`);

    expect(response.status).toBe(401);
  });
});
