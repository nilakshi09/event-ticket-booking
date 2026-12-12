import type { Express } from 'express';
import request from 'supertest';
import { prisma } from '../../src/lib/prisma';
import { seedAdmin } from '../../src/seed/seedAdmin';

export interface TestSession {
  userId: string;
  authHeader: string; // ready to use as the Authorization header value
}

let userCounter = 0;

/** Registers a fresh regular user through the API and returns their session. */
export async function createUserSession(app: Express): Promise<TestSession> {
  userCounter += 1;
  const response = await request(app)
    .post('/api/auth/register')
    .send({ name: `User ${userCounter}`, email: `user${userCounter}@example.com`, password: 'secret123' });

  return { userId: response.body.user.id, authHeader: `Bearer ${response.body.token}` };
}

/** Seeds an admin the same way production does, then logs in through the API. */
export async function createAdminSession(app: Express): Promise<TestSession> {
  const credentials = { name: 'Admin', email: 'admin@example.com', password: 'admin-pass-123' };
  await seedAdmin(prisma, credentials);

  const response = await request(app)
    .post('/api/auth/login')
    .send({ email: credentials.email, password: credentials.password });

  return { userId: response.body.user.id, authHeader: `Bearer ${response.body.token}` };
}
