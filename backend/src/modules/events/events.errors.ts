import { NotFoundError } from '../../errors/AppError';

/** Shared so every module reports a missing event the same way. */
export function eventNotFound(): NotFoundError {
  return new NotFoundError('EVENT_NOT_FOUND', 'Event not found');
}
