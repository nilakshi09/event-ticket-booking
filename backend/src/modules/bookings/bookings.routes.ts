import { Router } from 'express';
import { requireAuth } from '../../middleware/requireAuth';
import type { BookingController } from './bookings.controller';

/**
 * Mounted at /api. Auth is applied per route (not router-wide) so this router
 * doesn't swallow unrelated /api paths with a 401.
 */
export function createBookingRouter(controller: BookingController): Router {
  const router = Router();

  router.post('/events/:id/book', requireAuth, controller.book);

  return router;
}
