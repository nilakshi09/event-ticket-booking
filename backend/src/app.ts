import cors from 'cors';
import express, { type Express } from 'express';
import { env } from './config/env';
import { prisma } from './lib/prisma';
import { errorHandler } from './middleware/errorHandler';
import { AuthController } from './modules/auth/auth.controller';
import { createAuthRouter } from './modules/auth/auth.routes';
import { AuthService } from './modules/auth/auth.service';
import { BookingController } from './modules/bookings/bookings.controller';
import { createBookingRouter } from './modules/bookings/bookings.routes';
import { BookingService } from './modules/bookings/bookings.service';
import { EventController } from './modules/events/events.controller';
import { createEventRouter } from './modules/events/events.routes';
import { EventService } from './modules/events/events.service';
import { createHealthRouter } from './modules/health/health.routes';

export interface AppOptions {
  /** Browser origins allowed to call the API cross-origin. Defaults to CORS_ORIGIN. */
  corsOrigins?: string[];
}

/**
 * Builds the Express application without starting a server.
 * Keeping this separate from server.ts lets Supertest exercise the app in tests.
 * This is also the one place where services, controllers and routers are wired together.
 */
export function createApp({ corsOrigins = env.corsOrigins }: AppOptions = {}): Express {
  const app = express();

  // Only listed origins get CORS headers; with none listed, browsers on other sites are refused
  app.use(cors({ origin: corsOrigins }));
  app.use(express.json());

  app.use('/api/health', createHealthRouter());

  const authController = new AuthController(new AuthService(prisma));
  app.use('/api/auth', createAuthRouter(authController));

  // Booking routes are registered first: /api/events/:id/book lives under the events path
  const bookingController = new BookingController(new BookingService(prisma));
  app.use('/api', createBookingRouter(bookingController));

  const eventController = new EventController(new EventService(prisma));
  app.use('/api/events', createEventRouter(eventController));

  // Must be registered after all routes
  app.use(errorHandler);

  return app;
}
