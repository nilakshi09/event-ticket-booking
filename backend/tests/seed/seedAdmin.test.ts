import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { seedAdmin } from '../../src/seed/seedAdmin';
import { disconnectDatabase, resetDatabase } from '../helpers/db';

const app = createApp();

const admin = { name: 'Admin', email: 'admin@example.com', password: 'admin-pass-123' };

function login(email: string, password: string) {
  return request(app).post('/api/auth/login').send({ email, password });
}

describe('seedAdmin', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it('creates an admin who can log in through the API', async () => {
    await seedAdmin(prisma, admin);

    const response = await login(admin.email, admin.password);

    expect(response.status).toBe(200);
    expect(response.body.user).toMatchObject({ name: 'Admin', email: admin.email, role: 'ADMIN' });
  });

  it('is safe to run more than once', async () => {
    await seedAdmin(prisma, admin);
    await seedAdmin(prisma, admin);

    const admins = await prisma.user.findMany({ where: { email: admin.email } });
    expect(admins).toHaveLength(1);
    expect(admins[0].role).toBe('ADMIN');
  });

  it('promotes an existing user with that email and resets their password from the config', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Regular', email: admin.email, password: 'old-password-1' });

    await seedAdmin(prisma, admin);

    const withNewPassword = await login(admin.email, admin.password);
    expect(withNewPassword.status).toBe(200);
    expect(withNewPassword.body.user.role).toBe('ADMIN');

    const withOldPassword = await login(admin.email, 'old-password-1');
    expect(withOldPassword.status).toBe(401);
  });

  it('normalises the email the same way sign-up does', async () => {
    await seedAdmin(prisma, { ...admin, email: '  Admin@Example.COM ' });

    const response = await login('admin@example.com', admin.password);
    expect(response.status).toBe(200);
  });

  it('refuses invalid admin details instead of creating a weak admin', async () => {
    await expect(seedAdmin(prisma, { ...admin, password: 'short' })).rejects.toThrow();
    await expect(seedAdmin(prisma, { ...admin, email: 'not-an-email' })).rejects.toThrow();

    expect(await prisma.user.count()).toBe(0);
  });
});
