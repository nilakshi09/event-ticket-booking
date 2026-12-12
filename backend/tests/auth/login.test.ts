import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../../src/app';
import { disconnectDatabase, resetDatabase } from '../helpers/db';

const app = createApp();

const credentials = { email: 'nilakshi@example.com', password: 'secret123' };

function login(body: Record<string, unknown>) {
  return request(app).post('/api/auth/login').send(body);
}

describe('POST /api/auth/login', () => {
  let userId: string;

  beforeEach(async () => {
    await resetDatabase();
    const registered = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Nilakshi', ...credentials });
    userId = registered.body.user.id;
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it('returns 200 with a token and the public user details for valid credentials', async () => {
    const response = await login(credentials);

    expect(response.status).toBe(200);
    expect(response.body.user).toEqual({
      id: userId,
      name: 'Nilakshi',
      email: 'nilakshi@example.com',
      role: 'USER',
    });
  });

  it('issues a token signed for that user and role', async () => {
    const response = await login(credentials);

    const payload = jwt.verify(response.body.token, process.env.JWT_SECRET as string);
    expect(payload).toMatchObject({ sub: userId, role: 'USER' });
  });

  it('accepts the email in any letter case', async () => {
    const response = await login({ ...credentials, email: '  NILAKSHI@Example.com ' });

    expect(response.status).toBe(200);
  });

  it.each([
    ['the password is wrong', { ...credentials, password: 'wrong-password' }],
    ['no account has that email', { ...credentials, email: 'nobody@example.com' }],
  ])('returns 401 with the same generic message when %s', async (_case, body) => {
    const response = await login(body);

    expect(response.status).toBe(401);
    expect(response.body.error).toEqual({
      code: 'INVALID_CREDENTIALS',
      message: 'Invalid email or password',
    });
  });

  it.each([
    ['email is missing', { password: 'secret123' }, 'email'],
    ['email is not a valid address', { email: 'not-an-email', password: 'secret123' }, 'email'],
    ['password is missing', { email: 'nilakshi@example.com' }, 'password'],
  ])('returns 400 when %s', async (_case, body, field) => {
    const response = await login(body);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field })]),
    );
  });
});
