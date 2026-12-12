import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { disconnectDatabase, resetDatabase } from '../helpers/db';

const app = createApp();

describe('POST /api/auth/register', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it('creates a user and returns 201 with a token and the public user details', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Nilakshi',
      email: 'nilakshi@example.com',
      password: 'secret123',
    });

    expect(response.status).toBe(201);
    expect(typeof response.body.token).toBe('string');
    expect(response.body.user).toEqual({
      id: expect.any(String),
      name: 'Nilakshi',
      email: 'nilakshi@example.com',
      role: 'USER',
    });
  });

  it('never returns the password or its hash', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Nilakshi',
      email: 'nilakshi@example.com',
      password: 'secret123',
    });

    const body = JSON.stringify(response.body);
    expect(body).not.toContain('secret123');
    expect(response.body.user).not.toHaveProperty('password');
    expect(response.body.user).not.toHaveProperty('passwordHash');
  });

  it('rejects an email that is already registered with 409', async () => {
    const user = { name: 'Nilakshi', email: 'nilakshi@example.com', password: 'secret123' };
    await request(app).post('/api/auth/register').send(user);

    const response = await request(app)
      .post('/api/auth/register')
      .send({ ...user, name: 'Someone Else' });

    expect(response.status).toBe(409);
    expect(response.body.error).toEqual({
      code: 'EMAIL_TAKEN',
      message: 'An account with this email already exists',
    });
  });

  it('treats emails that differ only in letter case as the same account', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Nilakshi', email: 'nilakshi@example.com', password: 'secret123' });

    const response = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Nilakshi', email: 'NILAKSHI@Example.com', password: 'secret123' });

    expect(response.status).toBe(409);
  });

  it('ignores a role in the request body, so nobody can register as an admin', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Sneaky',
      email: 'sneaky@example.com',
      password: 'secret123',
      role: 'ADMIN',
    });

    expect(response.status).toBe(201);
    expect(response.body.user.role).toBe('USER');

    // Check what was actually stored, not just what the API reports
    const stored = await prisma.user.findUnique({ where: { email: 'sneaky@example.com' } });
    expect(stored?.role).toBe('USER');
  });
});
