import type { PrismaClient } from '../../generated/prisma/client';
import { isUuid } from '../../lib/ids';
import { eventNotFound } from '../events/events.errors';
import { EventAlreadyStartedError, NotEnoughSeatsError } from './bookings.errors';
import type { BookingWithEvent } from './bookings.mapper';

export interface BookTicketsInput {
  userId: string;
  eventId: string;
  tickets: number;
}

/** Business rules for bookings. Knows nothing about HTTP. */
export class BookingService {
  constructor(private readonly prisma: PrismaClient) {}

  /**
   * Records the booking and takes the seats in one transaction, so the two can never
   * get out of step. The price is copied from the event at this moment.
   */
  book({ userId, eventId, tickets }: BookTicketsInput): Promise<BookingWithEvent> {
    return this.prisma.$transaction(async (tx) => {
      const event = isUuid(eventId) ? await tx.event.findUnique({ where: { id: eventId } }) : null;

      if (!event) {
        throw eventNotFound();
      }
      if (event.startsAt <= new Date()) {
        throw new EventAlreadyStartedError();
      }
      if (event.seatsAvailable < tickets) {
        throw new NotEnoughSeatsError(event.seatsAvailable);
      }

      await tx.event.update({
        where: { id: eventId },
        data: { seatsAvailable: { decrement: tickets } },
      });

      return tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          unitPricePaise: event.ticketPricePaise,
          totalPricePaise: event.ticketPricePaise * tickets,
        },
        include: { event: true },
      });
    });
  }
}
