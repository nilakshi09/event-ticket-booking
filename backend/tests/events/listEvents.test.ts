import request from 'supertest';
import { createApp } from '../../src/app';
import { createAdminSession, createUserSession, type TestSession } from '../helpers/auth';
import { disconnectDatabase, resetDatabase } from '../helpers/db';
import { daysFromNow, insertEvent } from '../helpers/events';

const app = createApp();

const MINUTE_MS = 60 * 1000;

describe('GET /api/events', () => {
  let user: TestSession;

  beforeEach(async () => {
    await resetDatabase();
    user = await createUserSession(app);
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  function listEvents(query = '') {
    return request(app).get(`/api/events${query}`).set('Authorization', user.authHeader);
  }

  it('returns an empty list when there are no events', async () => {
    const response = await listEvents();

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  it('returns upcoming events, soonest first', async () => {
    const later = await insertEvent({ code: 'LATER', startsAt: daysFromNow(20) });
    const soonest = await insertEvent({ code: 'SOONEST', startsAt: daysFromNow(2) });
    const middle = await insertEvent({ code: 'MIDDLE', startsAt: daysFromNow(10) });

    const response = await listEvents();

    expect(response.status).toBe(200);
    expect(response.body.map((event: { id: string }) => event.id)).toEqual([
      soonest.id,
      middle.id,
      later.id,
    ]);
  });

  it('returns each event in the same shape as the other event endpoints', async () => {
    const event = await insertEvent({ code: 'CONC-001' });

    const response = await listEvents();

    expect(response.body[0]).toEqual({
      id: event.id,
      code: 'CONC-001',
      name: event.name,
      venue: event.venue,
      category: event.category,
      startsAt: event.startsAt.toISOString(),
      ticketPricePaise: event.ticketPricePaise,
      seatsAvailable: event.seatsAvailable,
    });
  });

  it('leaves out events that have already started', async () => {
    await insertEvent({ code: 'LAST-WEEK', startsAt: daysFromNow(-7) });
    await insertEvent({
      code: 'JUST-STARTED',
      startsAt: new Date(Date.now() - MINUTE_MS).toISOString(),
    });
    const upcoming = await insertEvent({ code: 'UPCOMING', startsAt: daysFromNow(1) });

    const response = await listEvents();

    expect(response.body.map((event: { code: string }) => event.code)).toEqual(['UPCOMING']);
    expect(response.body[0].id).toBe(upcoming.id);
  });

  it('still lists sold-out events, so users can see them (the UI disables booking)', async () => {
    await insertEvent({ code: 'SOLD-OUT', seatsAvailable: 0 });

    const response = await listEvents();

    expect(response.body).toHaveLength(1);
    expect(response.body[0].seatsAvailable).toBe(0);
  });

  describe('includePast', () => {
    async function insertPastAndUpcoming() {
      await insertEvent({ code: 'UPCOMING', startsAt: daysFromNow(5) });
      await insertEvent({ code: 'LONG-AGO', startsAt: daysFromNow(-30) });
      await insertEvent({ code: 'LAST-WEEK', startsAt: daysFromNow(-7) });
    }

    it('lets an admin see past and upcoming events together, in date order', async () => {
      const admin = await createAdminSession(app);
      await insertPastAndUpcoming();

      const response = await request(app)
        .get('/api/events?includePast=true')
        .set('Authorization', admin.authHeader);

      expect(response.status).toBe(200);
      expect(response.body.map((event: { code: string }) => event.code)).toEqual([
        'LONG-AGO',
        'LAST-WEEK',
        'UPCOMING',
      ]);
    });

    it('is ignored for regular users, who only ever see upcoming events', async () => {
      await insertPastAndUpcoming();

      const response = await listEvents('?includePast=true');

      expect(response.status).toBe(200);
      expect(response.body.map((event: { code: string }) => event.code)).toEqual(['UPCOMING']);
    });

    it('shows only upcoming events to an admin who passes includePast=false', async () => {
      const admin = await createAdminSession(app);
      await insertPastAndUpcoming();

      const response = await request(app)
        .get('/api/events?includePast=false')
        .set('Authorization', admin.authHeader);

      expect(response.body.map((event: { code: string }) => event.code)).toEqual(['UPCOMING']);
    });

    it('returns 400 for a value other than true or false', async () => {
      const response = await listEvents('?includePast=yes');

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'includePast' })]),
      );
    });
  });

  it('returns 401 without a token', async () => {
    const response = await request(app).get('/api/events');

    expect(response.status).toBe(401);
  });
});
