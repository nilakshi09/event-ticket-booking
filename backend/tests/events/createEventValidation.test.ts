import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { createAdminSession, type TestSession } from '../helpers/auth';
import { disconnectDatabase, resetDatabase } from '../helpers/db';
import { buildEventInput, daysFromNow } from '../helpers/events';

const app = createApp();

describe('POST /api/events - validation', () => {
  let admin: TestSession;

  beforeEach(async () => {
    await resetDatabase();
    admin = await createAdminSession(app);
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  function createEvent(body: Record<string, unknown>) {
    return request(app).post('/api/events').set('Authorization', admin.authHeader).send(body);
  }

  it.each([
    ['code is missing', { code: undefined }, 'code'],
    ['code is shorter than 3 characters', { code: 'AB' }, 'code'],
    ['code is longer than 20 characters', { code: 'A'.repeat(21) }, 'code'],
    ['code has a space', { code: 'CONC 001' }, 'code'],
    ['code has an underscore', { code: 'CONC_001' }, 'code'],
    ['name is blank', { name: '   ' }, 'name'],
    ['venue is missing', { venue: undefined }, 'venue'],
    ['category is not a known category', { category: 'PARTY' }, 'category'],
    ['startsAt is missing', { startsAt: undefined }, 'startsAt'],
    ['startsAt is not a date-time', { startsAt: 'next friday' }, 'startsAt'],
    ['startsAt is in the past', { startsAt: daysFromNow(-1) }, 'startsAt'],
    ['ticket price is negative', { ticketPricePaise: -100 }, 'ticketPricePaise'],
    ['ticket price is not a whole number of paise', { ticketPricePaise: 499.5 }, 'ticketPricePaise'],
    ['ticket price is a string', { ticketPricePaise: '49900' }, 'ticketPricePaise'],
    ['seats is zero', { seatsAvailable: 0 }, 'seatsAvailable'],
    ['seats is negative', { seatsAvailable: -5 }, 'seatsAvailable'],
    ['seats is not a whole number', { seatsAvailable: 2.5 }, 'seatsAvailable'],
  ])('returns 400 when %s', async (_case, overrides, field) => {
    const response = await createEvent(buildEventInput(overrides));

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field })]),
    );
    expect(await prisma.event.count()).toBe(0);
  });

  it('trims the event code and stores it in uppercase', async () => {
    const response = await createEvent(buildEventInput({ code: '  conc-2026-01 ' }));

    expect(response.status).toBe(201);
    expect(response.body.code).toBe('CONC-2026-01');
  });

  it('trims the name and venue', async () => {
    const response = await createEvent(
      buildEventInput({ name: '  Indie Night  ', venue: '  Indore  ' }),
    );

    expect(response.body.name).toBe('Indie Night');
    expect(response.body.venue).toBe('Indore');
  });

  it('accepts a free event with a ticket price of 0', async () => {
    const response = await createEvent(buildEventInput({ ticketPricePaise: 0 }));

    expect(response.status).toBe(201);
    expect(response.body.ticketPricePaise).toBe(0);
  });

  it('accepts a start time with a timezone offset and returns it in UTC', async () => {
    const nextYear = new Date().getUTCFullYear() + 1;
    const response = await createEvent(
      buildEventInput({ startsAt: `${nextYear}-03-20T19:30:00+05:30` }),
    );

    expect(response.status).toBe(201);
    expect(response.body.startsAt).toBe(`${nextYear}-03-20T14:00:00.000Z`);
  });
});
