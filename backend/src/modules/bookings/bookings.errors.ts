import { AppError, ConflictError, ForbiddenError, NotFoundError } from '../../errors/AppError';

export class NotEnoughSeatsError extends ConflictError {
  constructor(seatsAvailable: number) {
    super('NOT_ENOUGH_SEATS', NotEnoughSeatsError.messageFor(seatsAvailable));
  }

  private static messageFor(seatsAvailable: number): string {
    if (seatsAvailable === 0) return 'This event is sold out';
    const seats = seatsAvailable === 1 ? 'seat' : 'seats';
    return `Only ${seatsAvailable} ${seats} left for this event`;
  }
}

export class EventAlreadyStartedError extends AppError {
  constructor(message = 'This event has already started and can no longer be booked') {
    super(400, 'EVENT_ALREADY_STARTED', message);
  }
}

export function bookingNotFound(): NotFoundError {
  return new NotFoundError('BOOKING_NOT_FOUND', 'Booking not found');
}

export function notYourBooking(): ForbiddenError {
  return new ForbiddenError('You can only cancel your own bookings');
}

export function bookingAlreadyCancelled(): ConflictError {
  return new ConflictError('BOOKING_ALREADY_CANCELLED', 'This booking has already been cancelled');
}

export function tooLateToCancel(): EventAlreadyStartedError {
  return new EventAlreadyStartedError(
    'This event has already started, so the booking can no longer be cancelled',
  );
}
