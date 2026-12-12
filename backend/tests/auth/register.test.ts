import request from 'supertest';
import { createApp } from '../../src/app';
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
});
