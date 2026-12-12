import express, { type Express } from 'express';
import { prisma } from './lib/prisma';
import { errorHandler } from './middleware/errorHandler';
import { AuthController } from './modules/auth/auth.controller';
import { createAuthRouter } from './modules/auth/auth.routes';
import { AuthService } from './modules/auth/auth.service';
import { createHealthRouter } from './modules/health/health.routes';

/**
 * Builds the Express application without starting a server.
 * Keeping this separate from server.ts lets Supertest exercise the app in tests.
 * This is also the one place where services, controllers and routers are wired together.
 */
export function createApp(): Express {
  const app = express();

  app.use(express.json());

  app.use('/api/health', createHealthRouter());

  const authController = new AuthController(new AuthService(prisma));
  app.use('/api/auth', createAuthRouter(authController));

  // Must be registered after all routes
  app.use(errorHandler);

  return app;
}
