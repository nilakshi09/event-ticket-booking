import express from 'express';
import request from 'supertest';
import { createApp } from '../../src/app';
import { errorHandler } from '../../src/middleware/errorHandler';

describe('error handling', () => {
  describe('unexpected errors', () => {
    function appThatThrows(error: Error) {
      const app = express();
      app.get('/boom', () => {
        throw error;
      });
      app.use(errorHandler);
      return app;
    }

    let consoleError: jest.SpyInstance;

    beforeEach(() => {
      consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    });

    afterEach(() => {
      consoleError.mockRestore();
    });

    it('returns a generic 500 without leaking internal details', async () => {
      const response = await request(appThatThrows(new Error('db password is hunter2'))).get('/boom');

      expect(response.status).toBe(500);
      expect(response.body).toEqual({
        error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' },
      });
      expect(JSON.stringify(response.body)).not.toContain('hunter2');
    });

    it('logs the real error on the server so it can be investigated', async () => {
      const error = new Error('something broke');

      await request(appThatThrows(error)).get('/boom');

      expect(consoleError).toHaveBeenCalledWith(error);
    });
  });

  describe('request bodies', () => {
    const app = createApp();

    it('returns 400 INVALID_JSON when the body is not valid JSON', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .set('Content-Type', 'application/json')
        .send('{"email": "nilakshi@example.com", ');

      expect(response.status).toBe(400);
      expect(response.body.error).toEqual({
        code: 'INVALID_JSON',
        message: 'Request body is not valid JSON',
      });
    });

    it('lists every invalid field, with a general message, when there are several', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({ name: '', email: 'not-an-email', password: 'short' });

      expect(response.status).toBe(400);
      expect(response.body.error.message).toBe('Request validation failed');
      expect(response.body.error.details.map((detail: { field: string }) => detail.field)).toEqual([
        'name',
        'email',
        'password',
      ]);
    });
  });
});
