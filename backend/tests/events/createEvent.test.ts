import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { createAdminSession, createUserSession } from '../helpers/auth';
import { disconnectDatabase, resetDatabase } from '../helpers/db';
import { buildEventInput } from '../helpers/events';

const app = createApp();

describe('POST /api/events', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it('lets an admin create an event and returns it with 201', async () => {
    const admin = await createAdminSession(app);
    const input = buildEventInput({ code: 'CONC-001' });

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', admin.authHeader)
      .send(input);

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      id: expect.any(String),
      code: 'CONC-001',
      name: input.name,
      venue: input.venue,
      category: 'CONCERT',
      startsAt: input.startsAt,
      ticketPricePaise: 49900,
      seatsAvailable: 100,
    });
  });

  it('stores the event in the database', async () => {
    const admin = await createAdminSession(app);

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', admin.authHeader)
      .send(buildEventInput({ code: 'CONC-001' }));

    const stored = await prisma.event.findUnique({ where: { id: response.body.id } });
    expect(stored?.code).toBe('CONC-001');
  });

  it('returns 401 without a token', async () => {
    const response = await request(app).post('/api/events').send(buildEventInput());

    expect(response.status).toBe(401);
  });

  it('returns 403 for a logged-in user who is not an admin', async () => {
    const user = await createUserSession(app);

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', user.authHeader)
      .send(buildEventInput());

    expect(response.status).toBe(403);
    expect(await prisma.event.count()).toBe(0);
  });
});
