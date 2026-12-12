import express, { type Express } from 'express';
import { prisma } from './lib/prisma';
import { errorHandler } from './middleware/errorHandler';
import { AuthController } from './modules/auth/auth.controller';
import { createAuthRouter } from './modules/auth/auth.routes';
import { AuthService } from './modules/auth/auth.service';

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

  const authController = new AuthController(new AuthService(prisma));
  app.use('/api/auth', createAuthRouter(authController));

  // Must be registered after all routes
  app.use(errorHandler);

  return app;
}
