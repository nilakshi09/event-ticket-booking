import { AppError, ConflictError } from '../../errors/AppError';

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
  constructor() {
    super(400, 'EVENT_ALREADY_STARTED', 'This event has already started and can no longer be booked');
  }
}
