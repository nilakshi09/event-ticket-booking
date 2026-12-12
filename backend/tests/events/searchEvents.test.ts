import request from 'supertest';
import { createApp } from '../../src/app';
import { createAdminSession, createUserSession, type TestSession } from '../helpers/auth';
import { disconnectDatabase, resetDatabase } from '../helpers/db';
import { daysFromNow, insertEvent } from '../helpers/events';

const app = createApp();

// A fixed future year keeps the date tests readable and always "upcoming"
const YEAR = new Date().getUTCFullYear() + 1;

async function insertCatalogue() {
  await insertEvent({
    code: 'INDIE',
    name: 'Indie Night Live',
    venue: 'Brilliant Convention Centre, Indore',
    category: 'CONCERT',
    startsAt: `${YEAR}-03-20T19:30:00+05:30`, // 7:30 pm IST on 20 March
    ticketPricePaise: 49900,
  });
  await insertEvent({
    code: 'TECH',
    name: 'Tech Summit',
    venue: 'Jio World Centre, Mumbai',
    category: 'CONFERENCE',
    startsAt: `${YEAR}-03-21T01:00:00+05:30`, // 1:00 am IST on 21 March (still 20 March in UTC)
    ticketPricePaise: 150000,
  });
  await insertEvent({
    code: 'CRICKET',
    name: 'Cricket Finals',
    venue: 'Holkar Stadium, Indore',
    category: 'SPORTS',
    startsAt: `${YEAR}-04-10T15:00:00Z`,
    ticketPricePaise: 99900,
  });
  await insertEvent({
    code: 'HAMLET',
    name: 'Hamlet',
    venue: 'Prithvi Theatre, Mumbai',
    category: 'THEATRE',
    startsAt: `${YEAR}-05-01T14:00:00Z`,
    ticketPricePaise: 0,
  });
  await insertEvent({
    code: 'INDIE-OLD',
    name: 'Indie Night Classic',
    venue: 'Brilliant Convention Centre, Indore',
    category: 'CONCERT',
    startsAt: daysFromNow(-10), // already happened
    ticketPricePaise: 39900,
  });
}

describe('GET /api/events/search', () => {
  let user: TestSession;

  beforeEach(async () => {
    await resetDatabase();
    user = await createUserSession(app);
    await insertCatalogue();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  async function searchCodes(query: string, authHeader = user.authHeader) {
    const response = await request(app)
      .get(`/api/events/search${query}`)
      .set('Authorization', authHeader);
    expect(response.status).toBe(200);
    return response.body.map((event: { code: string }) => event.code);
  }

  it('is not mistaken for an event id, and with no filters returns all upcoming events', async () => {
    expect(await searchCodes('')).toEqual(['INDIE', 'TECH', 'CRICKET', 'HAMLET']);
  });

  describe('name and venue', () => {
    it('matches part of the name, ignoring letter case', async () => {
      expect(await searchCodes('?name=indie')).toEqual(['INDIE']);
      expect(await searchCodes('?name=NIGHT')).toEqual(['INDIE']);
    });

    it('matches part of the venue, ignoring letter case', async () => {
      expect(await searchCodes('?venue=indore')).toEqual(['INDIE', 'CRICKET']);
    });

    it('treats % and _ as plain characters, not wildcards', async () => {
      expect(await searchCodes('?name=%25')).toEqual([]);
      expect(await searchCodes('?name=_')).toEqual([]);
    });
  });

  describe('category', () => {
    it('matches the category exactly, accepting any letter case', async () => {
      expect(await searchCodes('?category=concert')).toEqual(['INDIE']);
      expect(await searchCodes('?category=THEATRE')).toEqual(['HAMLET']);
    });
  });

  describe('date range', () => {
    it('finds events within a local (IST) day, using the timezone in the query', async () => {
      const from = encodeURIComponent(`${YEAR}-03-20T00:00:00+05:30`);
      const to = encodeURIComponent(`${YEAR}-03-20T23:59:59.999+05:30`);

      // TECH starts at 1:00 am IST on the 21st, so it is not part of the 20th in India
      expect(await searchCodes(`?dateFrom=${from}&dateTo=${to}`)).toEqual(['INDIE']);
    });

    it('includes events starting exactly on either boundary', async () => {
      const from = encodeURIComponent(`${YEAR}-03-20T19:30:00+05:30`); // INDIE's start
      const to = encodeURIComponent(`${YEAR}-04-10T15:00:00Z`); // CRICKET's start

      expect(await searchCodes(`?dateFrom=${from}&dateTo=${to}`)).toEqual([
        'INDIE',
        'TECH',
        'CRICKET',
      ]);
    });

    it('accepts just one end of the range', async () => {
      const from = encodeURIComponent(`${YEAR}-04-01T00:00:00Z`);
      expect(await searchCodes(`?dateFrom=${from}`)).toEqual(['CRICKET', 'HAMLET']);
    });
  });

  describe('price range', () => {
    it('includes prices equal to either boundary', async () => {
      expect(await searchCodes('?minPrice=49900&maxPrice=99900')).toEqual(['INDIE', 'CRICKET']);
    });

    it('finds free events', async () => {
      expect(await searchCodes('?maxPrice=0')).toEqual(['HAMLET']);
    });

    it('accepts just a minimum', async () => {
      expect(await searchCodes('?minPrice=100000')).toEqual(['TECH']);
    });
  });

  describe('combining filters', () => {
    it('applies every filter given', async () => {
      expect(await searchCodes('?venue=mumbai&maxPrice=0')).toEqual(['HAMLET']);
      expect(await searchCodes('?category=concert&name=indie&maxPrice=50000')).toEqual(['INDIE']);
      expect(await searchCodes('?venue=indore&category=sports&minPrice=1')).toEqual(['CRICKET']);
    });

    it('returns an empty list when nothing matches all filters', async () => {
      expect(await searchCodes('?venue=mumbai&category=sports')).toEqual([]);
    });
  });

  describe('includePast', () => {
    it('lets an admin search past events too', async () => {
      const admin = await createAdminSession(app);

      expect(await searchCodes('?name=indie&includePast=true', admin.authHeader)).toEqual([
        'INDIE-OLD',
        'INDIE',
      ]);
    });

    it('is ignored for regular users', async () => {
      expect(await searchCodes('?name=indie&includePast=true')).toEqual(['INDIE']);
    });
  });

  it('returns 401 without a token', async () => {
    const response = await request(app).get('/api/events/search?name=indie');

    expect(response.status).toBe(401);
  });
});
