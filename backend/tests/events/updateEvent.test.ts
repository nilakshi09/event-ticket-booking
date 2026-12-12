import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { createAdminSession, createUserSession, type TestSession } from '../helpers/auth';
import { disconnectDatabase, resetDatabase } from '../helpers/db';
import { daysFromNow, insertEvent } from '../helpers/events';

const app = createApp();

describe('PUT /api/events/:id', () => {
  let admin: TestSession;

  beforeEach(async () => {
    await resetDatabase();
    admin = await createAdminSession(app);
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  function updateEvent(id: string, body: Record<string, unknown>, authHeader = admin.authHeader) {
    return request(app).put(`/api/events/${id}`).set('Authorization', authHeader).send(body);
  }

  describe('successful updates', () => {
    it('changes only the fields that are sent and returns the updated event', async () => {
      const event = await insertEvent({ code: 'CONC-001', name: 'Old Name', seatsAvailable: 80 });

      const response = await updateEvent(event.id, { name: 'New Name' });

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        id: event.id,
        code: 'CONC-001',
        name: 'New Name',
        venue: event.venue,
        category: event.category,
        startsAt: event.startsAt.toISOString(),
        ticketPricePaise: event.ticketPricePaise,
        seatsAvailable: 80,
      });
    });

    it('applies the same normalisation as create', async () => {
      const event = await insertEvent();

      const response = await updateEvent(event.id, {
        code: '  conc-new ',
        venue: '  Indore  ',
        category: 'SPORTS',
        startsAt: daysFromNow(60),
        ticketPricePaise: 0,
      });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ code: 'CONC-NEW', venue: 'Indore', category: 'SPORTS', ticketPricePaise: 0 });
    });

    it('allows keeping the event its own code (not a conflict with itself)', async () => {
      const event = await insertEvent({ code: 'CONC-001' });

      const response = await updateEvent(event.id, { code: 'conc-001', name: 'Renamed' });

      expect(response.status).toBe(200);
      expect(response.body.code).toBe('CONC-001');
    });

    it('allows correcting details of an event that has already started', async () => {
      const startedEvent = await insertEvent({ startsAt: daysFromNow(-1), name: 'Typo Nite' });

      const response = await updateEvent(startedEvent.id, { name: 'Typo Night' });

      expect(response.status).toBe(200);
      expect(response.body.name).toBe('Typo Night');
    });
  });

  describe('rejected updates', () => {
    it('returns 400 and leaves seats unchanged when seatsAvailable is sent', async () => {
      const event = await insertEvent({ seatsAvailable: 80 });

      const response = await updateEvent(event.id, { seatsAvailable: 500 });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.details).toEqual([
        { field: 'seatsAvailable', message: 'Seats can only be changed with add-seats' },
      ]);
      const stored = await prisma.event.findUnique({ where: { id: event.id } });
      expect(stored?.seatsAvailable).toBe(80);
    });

    it('returns 400 when the body has no fields to update', async () => {
      const event = await insertEvent();

      const response = await updateEvent(event.id, {});

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.message).toBe('Provide at least one field to update');
    });

    it.each([
      ['code has invalid characters', { code: 'BAD CODE' }, 'code'],
      ['name is blank', { name: '  ' }, 'name'],
      ['category is unknown', { category: 'PARTY' }, 'category'],
      ['startsAt is in the past', { startsAt: daysFromNow(-1) }, 'startsAt'],
      ['ticket price is negative', { ticketPricePaise: -1 }, 'ticketPricePaise'],
    ])('returns 400 when %s, and changes nothing', async (_case, body, field) => {
      const event = await insertEvent();

      const response = await updateEvent(event.id, body);

      expect(response.status).toBe(400);
      expect(response.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field })]),
      );
      const stored = await prisma.event.findUnique({ where: { id: event.id } });
      expect(stored).toEqual(event);
    });

    it('returns 409 when changing to a code another event already uses', async () => {
      await insertEvent({ code: 'TAKEN-001' });
      const event = await insertEvent({ code: 'MINE-001' });

      const response = await updateEvent(event.id, { code: 'taken-001' });

      expect(response.status).toBe(409);
      expect(response.body.error).toEqual({
        code: 'EVENT_CODE_TAKEN',
        message: 'An event with code TAKEN-001 already exists',
      });
    });

    it('returns 404 for an event that does not exist', async () => {
      const response = await updateEvent(randomUUID(), { name: 'Ghost' });

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('EVENT_NOT_FOUND');
    });

    it('returns 403 for a regular user and changes nothing', async () => {
      const user = await createUserSession(app);
      const event = await insertEvent({ name: 'Original' });

      const response = await updateEvent(event.id, { name: 'Hacked' }, user.authHeader);

      expect(response.status).toBe(403);
      const stored = await prisma.event.findUnique({ where: { id: event.id } });
      expect(stored?.name).toBe('Original');
    });

    it('returns 401 without a token', async () => {
      const event = await insertEvent();

      const response = await request(app).put(`/api/events/${event.id}`).send({ name: 'X' });

      expect(response.status).toBe(401);
    });
  });
});
