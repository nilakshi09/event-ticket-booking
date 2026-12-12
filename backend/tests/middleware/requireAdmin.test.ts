import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { errorHandler } from '../../src/middleware/errorHandler';
import { requireAdmin } from '../../src/middleware/requireAdmin';
import { requireAuth } from '../../src/middleware/requireAuth';

/**
 * Mirrors how admin routes will be wired: requireAuth first, then requireAdmin.
 * /admin-only-unguarded skips requireAuth to check requireAdmin is safe on its own.
 */
function buildTestApp() {
  const app = express();
  app.get('/admin-only', requireAuth, requireAdmin, (_req, res) => {
    res.json({ ok: true });
  });
  app.get('/admin-only-unguarded', requireAdmin, (_req, res) => {
    res.json({ ok: true });
  });
  app.use(errorHandler);
  return app;
}

const app = buildTestApp();

function bearer(role: 'USER' | 'ADMIN') {
  const token = jwt.sign({ sub: 'user-123', role }, process.env.JWT_SECRET as string, {
    expiresIn: '1h',
  });
  return `Bearer ${token}`;
}

describe('requireAdmin middleware', () => {
  it('lets an admin through', async () => {
    const response = await request(app).get('/admin-only').set('Authorization', bearer('ADMIN'));

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ok: true });
  });

  it('returns 403 FORBIDDEN for a logged-in user who is not an admin', async () => {
    const response = await request(app).get('/admin-only').set('Authorization', bearer('USER'));

    expect(response.status).toBe(403);
    expect(response.body.error).toEqual({
      code: 'FORBIDDEN',
      message: 'You do not have permission to do this',
    });
  });

  it('still returns 401 when there is no token at all', async () => {
    const response = await request(app).get('/admin-only');

    expect(response.status).toBe(401);
  });

  it('returns 401 if used without requireAuth, rather than letting the request through', async () => {
    const response = await request(app)
      .get('/admin-only-unguarded')
      .set('Authorization', bearer('ADMIN'));

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('AUTH_REQUIRED');
  });
});
