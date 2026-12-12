import express, { type Express } from 'express';

/**
 * Builds the Express application without starting a server.
 * Keeping this separate from server.ts lets Supertest exercise the app in tests.
 */
export function createApp(): Express {
  const app = express();

  app.use(express.json());

  // Lightweight liveness check, used by deploy platforms and uptime monitors.
  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  return app;
}
