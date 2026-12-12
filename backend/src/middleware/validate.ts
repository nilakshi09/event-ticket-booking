import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';
import { ValidationError } from '../errors/AppError';

/**
 * Validates req.body against a Zod schema.
 * On success the body is replaced with the parsed (trimmed, normalised) data,
 * so controllers only ever see clean input.
 */
export function validateBody(schema: ZodType): RequestHandler {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      throw new ValidationError(details);
    }

    req.body = result.data;
    next();
  };
}
