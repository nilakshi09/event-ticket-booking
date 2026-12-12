import { ConflictError, NotFoundError } from '../../errors/AppError';

/** Shared so every module reports a missing event the same way. */
export function eventNotFound(): NotFoundError {
  return new NotFoundError('EVENT_NOT_FOUND', 'Event not found');
}

export function eventHasBookings(): ConflictError {
  return new ConflictError(
    'EVENT_HAS_BOOKINGS',
    "This event has confirmed bookings and can't be deleted. Cancel them first",
  );
}
