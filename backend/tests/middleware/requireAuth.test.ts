import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { errorHandler } from '../../src/middleware/errorHandler';
import { requireAuth } from '../../src/middleware/requireAuth';

/**
 * A tiny app with one protected route, so the middleware can be tested on its own
 * before any real protected endpoint exists.
 */
function buildTestApp() {
  const app = express();
  app.get('/protected', requireAuth, (req, res) => {
    res.json({ user: req.user });
  });
  app.use(errorHandler);
  return app;
}

const app = buildTestApp();
const secret = () => process.env.JWT_SECRET as string;

function tokenFor(payload: object, signingSecret = secret()) {
  return jwt.sign(payload, signingSecret, { expiresIn: '1h' });
}

describe('requireAuth middleware', () => {
  it('lets a request with a valid token through and exposes the user id and role', async () => {
    const token = tokenFor({ sub: 'user-123', role: 'USER' });

    const response = await request(app).get('/protected').set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.user).toEqual({ id: 'user-123', role: 'USER' });
  });

  it('returns 401 AUTH_REQUIRED when there is no Authorization header', async () => {
    const response = await request(app).get('/protected');

    expect(response.status).toBe(401);
    expect(response.body.error).toEqual({
      code: 'AUTH_REQUIRED',
      message: 'Please log in to continue',
    });
  });

  it('returns 401 AUTH_REQUIRED when the header does not use the Bearer scheme', async () => {
    const token = tokenFor({ sub: 'user-123', role: 'USER' });

    const response = await request(app).get('/protected').set('Authorization', `Token ${token}`);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('AUTH_REQUIRED');
  });

  it.each([
    ['is not a JWT at all', () => 'not-a-real-token'],
    ['was signed with a different secret', () => tokenFor({ sub: 'user-123', role: 'USER' }, 'some-other-secret')],
    [
      'has expired',
      () => jwt.sign({ sub: 'user-123', role: 'USER', exp: Math.floor(Date.now() / 1000) - 60 }, secret()),
    ],
    ['is missing the user id', () => tokenFor({ role: 'USER' })],
    ['has an unknown role', () => tokenFor({ sub: 'user-123', role: 'SUPERUSER' })],
  ])('returns 401 INVALID_TOKEN when the token %s', async (_case, makeToken) => {
    const response = await request(app)
      .get('/protected')
      .set('Authorization', `Bearer ${makeToken()}`);

    expect(response.status).toBe(401);
    expect(response.body.error).toEqual({
      code: 'INVALID_TOKEN',
      message: 'Your session is invalid or has expired. Please log in again',
    });
  });
});
