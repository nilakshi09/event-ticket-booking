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
      // With a single problem, its own message is the most useful summary for the client
      const message = details.length === 1 ? details[0].message : undefined;
      throw new ValidationError(details, message);
    }

    req.body = result.data;
    next();
  };
}
