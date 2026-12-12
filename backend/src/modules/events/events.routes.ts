import { Router } from 'express';
import { requireAdmin } from '../../middleware/requireAdmin';
import { requireAuth } from '../../middleware/requireAuth';
import type { EventController } from './events.controller';

export function createEventRouter(controller: EventController): Router {
  const router = Router();

  // Every events endpoint needs a logged-in user (spec: events are protected)
  router.use(requireAuth);

  router.post('/', requireAdmin, controller.create);

  return router;
}
