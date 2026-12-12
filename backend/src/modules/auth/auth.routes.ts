import { Router } from 'express';
import { validateBody } from '../../middleware/validate';
import type { AuthController } from './auth.controller';
import { registerSchema } from './auth.schemas';

export function createAuthRouter(controller: AuthController): Router {
  const router = Router();

  router.post('/register', validateBody(registerSchema), controller.register);

  return router;
}
