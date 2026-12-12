import type { Prisma, PrismaClient } from '../../generated/prisma/client';
import type { AppError } from '../../errors/AppError';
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
   * Takes the seats and records the booking in one transaction.
   *
   * Seats are taken with a single conditional UPDATE ("decrement only if enough seats
   * are left and the event hasn't started"). Postgres locks the row while it checks and
   * decrements, so parallel requests can't both take the same last seats; whoever comes
   * second sees the updated count and is turned away with a clear 409.
   */
  async book({ userId, eventId, tickets }: BookTicketsInput): Promise<BookingWithEvent> {
    if (!isUuid(eventId)) {
      throw eventNotFound();
    }

    return this.prisma.$transaction(async (tx) => {
      const now = new Date();
      const { count } = await tx.event.updateMany({
        where: { id: eventId, seatsAvailable: { gte: tickets }, startsAt: { gt: now } },
        data: { seatsAvailable: { decrement: tickets } },
      });

      if (count === 0) {
        throw await explainWhyNotBookable(tx, eventId, now);
      }

      // Our UPDATE holds the row lock, so this is the price at the moment of booking
      const event = await tx.event.findUniqueOrThrow({ where: { id: eventId } });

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

  /** All of a user's bookings, confirmed and cancelled, newest first. */
  listForUser(userId: string): Promise<BookingWithEvent[]> {
    return this.prisma.booking.findMany({
      where: { userId },
      orderBy: { bookedAt: 'desc' },
      include: { event: true },
    });
  }
}

/** The conditional update matched nothing; work out which rule stopped it. */
async function explainWhyNotBookable(
  tx: Prisma.TransactionClient,
  eventId: string,
  now: Date,
): Promise<AppError> {
  const event = await tx.event.findUnique({ where: { id: eventId } });

  if (!event) {
    return eventNotFound();
  }
  if (event.startsAt <= now) {
    return new EventAlreadyStartedError();
  }
  return new NotEnoughSeatsError(event.seatsAvailable);
}
