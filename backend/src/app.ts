import express, { type Express } from 'express';

/**
 * Builds the Express application without starting a server.
 * Keeping this separate from server.ts lets Supertest exercise the app in tests.
 */
export function createApp(): Express {
  const app = express();

  app.use(express.json());

  return app;
}
