import { Router } from 'express';

/** Lightweight liveness check, used by deploy platforms and uptime monitors. */
export function createHealthRouter(): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  return router;
}
