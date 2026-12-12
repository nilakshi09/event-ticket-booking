import type { ErrorRequestHandler } from 'express';
import { AppError } from '../errors/AppError';

/**
 * Last middleware in the chain. Known AppErrors become their own status and body;
 * anything unexpected is logged and hidden behind a generic 500.
 */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined && { details: err.details }),
      },
    });
    return;
  }

  console.error(err);
  res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' },
  });
};
