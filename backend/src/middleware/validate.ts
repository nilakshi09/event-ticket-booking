import type { Request, RequestHandler, Response } from 'express';
import type { ZodType } from 'zod';
import { ValidationError } from '../errors/AppError';

/**
 * Validates req.body against a Zod schema.
 * On success the body is replaced with the parsed (trimmed, normalised) data,
 * so controllers only ever see clean input.
 */
export function validateBody(schema: ZodType): RequestHandler {
  return (req, _res, next) => {
    req.body = parseOrThrow(schema, req.body);
    next();
  };
}

/**
 * Validates the query string against a Zod schema.
 * Express 5 makes req.query read-only, so the parsed result goes in res.locals.query;
 * read it with getValidatedQuery.
 */
export function validateQuery(schema: ZodType): RequestHandler {
  return (req, res, next) => {
    res.locals.query = parseOrThrow(schema, req.query);
    next();
  };
}

export function getValidatedQuery<T>(res: Response): T {
  return res.locals.query as T;
}

/** The body after validateBody has checked and normalised it. */
export function getValidatedBody<T>(req: Request): T {
  return req.body as T;
}

function parseOrThrow(schema: ZodType, input: unknown): unknown {
  const result = schema.safeParse(input);

  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    // With a single problem, its own message is the most useful summary for the client
    const message = details.length === 1 ? details[0].message : undefined;
    throw new ValidationError(details, message);
  }

  return result.data;
}
