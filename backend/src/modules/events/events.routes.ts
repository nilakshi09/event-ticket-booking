import { Router } from 'express';
import { requireAdmin } from '../../middleware/requireAdmin';
import { requireAuth } from '../../middleware/requireAuth';
import { validateBody, validateQuery } from '../../middleware/validate';
import type { EventController } from './events.controller';
import { createEventSchema, listEventsQuerySchema, updateEventSchema } from './events.schemas';

export function createEventRouter(controller: EventController): Router {
  const router = Router();

  // Every events endpoint needs a logged-in user (spec: events are protected)
  router.use(requireAuth);

  router.get('/', validateQuery(listEventsQuerySchema), controller.list);
  router.post('/', requireAdmin, validateBody(createEventSchema), controller.create);
  router.get('/:id', controller.getById);
  router.put('/:id', requireAdmin, validateBody(updateEventSchema), controller.update);
  router.delete('/:id', requireAdmin, controller.delete);

  return router;
}
