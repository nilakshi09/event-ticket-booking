import { Router } from 'express';
import { requireAuth } from '../../middleware/requireAuth';
import { validateBody } from '../../middleware/validate';
import type { BookingController } from './bookings.controller';
import { bookTicketsSchema } from './bookings.schemas';

/**
 * Mounted at /api. Auth is applied per route (not router-wide) so this router
 * doesn't swallow unrelated /api paths with a 401.
 */
export function createBookingRouter(controller: BookingController): Router {
  const router = Router();

  router.post('/events/:id/book', requireAuth, validateBody(bookTicketsSchema), controller.book);
  router.get('/bookings/me', requireAuth, controller.listMine);
  router.post('/bookings/:id/cancel', requireAuth, controller.cancel);

  return router;
}
