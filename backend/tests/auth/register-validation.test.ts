import request from 'supertest';
import { createApp } from '../../src/app';
import { disconnectDatabase, resetDatabase } from '../helpers/db';

const app = createApp();

const validUser = {
  name: 'Nilakshi',
  email: 'nilakshi@example.com',
  password: 'secret123',
};

function register(body: Record<string, unknown>) {
  return request(app).post('/api/auth/register').send(body);
}

describe('POST /api/auth/register - validation', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it.each([
    ['name is missing', { ...validUser, name: undefined }, 'name'],
    ['name is blank', { ...validUser, name: '   ' }, 'name'],
    ['email is missing', { ...validUser, email: undefined }, 'email'],
    ['email is not a valid address', { ...validUser, email: 'not-an-email' }, 'email'],
    ['password is missing', { ...validUser, password: undefined }, 'password'],
    ['password is shorter than 8 characters', { ...validUser, password: 'short' }, 'password'],
  ])('rejects the request with 400 when %s', async (_case, body, field) => {
    const response = await register(body);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field })]),
    );
  });

  it('stores the email in lowercase with surrounding spaces removed', async () => {
    const response = await register({ ...validUser, email: '  Nilakshi@Example.COM ' });

    expect(response.status).toBe(201);
    expect(response.body.user.email).toBe('nilakshi@example.com');
  });
});
