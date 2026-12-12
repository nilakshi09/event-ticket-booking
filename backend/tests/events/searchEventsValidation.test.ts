import request from 'supertest';
import { createApp } from '../../src/app';
import { createUserSession, type TestSession } from '../helpers/auth';
import { disconnectDatabase, resetDatabase } from '../helpers/db';
import { insertEvent } from '../helpers/events';

const app = createApp();

const YEAR = new Date().getUTCFullYear() + 1;
const iso = (value: string) => encodeURIComponent(value);

describe('GET /api/events/search - validation and edge cases', () => {
  let user: TestSession;

  beforeEach(async () => {
    await resetDatabase();
    user = await createUserSession(app);
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  function search(query: string) {
    return request(app).get(`/api/events/search${query}`).set('Authorization', user.authHeader);
  }

  it.each([
    ['category is unknown', '?category=party', 'category'],
    ['minPrice is not a number', '?minPrice=cheap', 'minPrice'],
    ['minPrice is negative', '?minPrice=-100', 'minPrice'],
    ['maxPrice has decimals', '?maxPrice=499.50', 'maxPrice'],
    ['dateFrom is not a date', '?dateFrom=tomorrow', 'dateFrom'],
    ['dateTo has no timezone', `?dateTo=${iso(`${YEAR}-03-20T23:59:59`)}`, 'dateTo'],
    ['includePast is not true or false', '?includePast=yes', 'includePast'],
    ['minPrice is greater than maxPrice', '?minPrice=50000&maxPrice=10000', 'minPrice'],
    [
      'dateFrom is after dateTo',
      `?dateFrom=${iso(`${YEAR}-04-01T00:00:00Z`)}&dateTo=${iso(`${YEAR}-03-01T00:00:00Z`)}`,
      'dateFrom',
    ],
  ])('returns 400 when %s', async (_case, query, field) => {
    const response = await search(query);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field })]),
    );
  });

  it('explains an inverted price range clearly', async () => {
    const response = await search('?minPrice=50000&maxPrice=10000');

    expect(response.body.error.message).toBe('minPrice cannot be greater than maxPrice');
  });

  it('explains an inverted date range clearly', async () => {
    const response = await search(
      `?dateFrom=${iso(`${YEAR}-04-01T00:00:00Z`)}&dateTo=${iso(`${YEAR}-03-01T00:00:00Z`)}`,
    );

    expect(response.body.error.message).toBe('dateFrom cannot be after dateTo');
  });

  it('accepts equal min and max prices, and equal start and end dates', async () => {
    const sameMoment = iso(`${YEAR}-03-20T14:00:00Z`);

    const prices = await search('?minPrice=49900&maxPrice=49900');
    const dates = await search(`?dateFrom=${sameMoment}&dateTo=${sameMoment}`);

    expect(prices.status).toBe(200);
    expect(dates.status).toBe(200);
  });

  it('treats an empty name or venue as no filter', async () => {
    await insertEvent({ code: 'ANY' });

    const response = await search('?name=&venue=%20%20');

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(1);
  });

  it('still finds names that really contain %, _ or a backslash', async () => {
    await insertEvent({ code: 'PCT', name: '100% Live' });
    await insertEvent({ code: 'UND', name: 'snake_case meetup' });
    await insertEvent({ code: 'BSL', name: 'Back\\slash Fest' });
    await insertEvent({ code: 'PLAIN', name: 'Plain show' });

    const codes = async (query: string) =>
      (await search(query)).body.map((event: { code: string }) => event.code);

    expect(await codes(`?name=${iso('0% L')}`)).toEqual(['PCT']);
    expect(await codes('?name=e_c')).toEqual(['UND']);
    expect(await codes(`?name=${iso('k\\s')}`)).toEqual(['BSL']);
  });
});
