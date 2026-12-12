import { BookingStatus, type Prisma, type PrismaClient } from '../../generated/prisma/client';
import type { AppError } from '../../errors/AppError';
import { isUuid } from '../../lib/ids';
import { eventNotFound } from '../events/events.errors';
import {
  bookingAlreadyCancelled,
  bookingNotFound,
  EventAlreadyStartedError,
  NotEnoughSeatsError,
  notYourBooking,
  tooLateToCancel,
} from './bookings.errors';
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

  /**
   * Cancels a booking and returns its tickets to the event, in one transaction.
   * Only the user who made the booking may cancel it, and only before the event starts.
   *
   * The status flip is a conditional UPDATE ("only if still CONFIRMED"). If the same booking
   * is cancelled twice at the same moment, Postgres makes the second wait for the first;
   * it then no longer matches, so the seats are returned exactly once.
   */
  async cancel(bookingId: string, userId: string): Promise<BookingWithEvent> {
    if (!isUuid(bookingId)) {
      throw bookingNotFound();
    }

    return this.prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { event: true },
      });

      if (!booking) throw bookingNotFound();
      if (booking.userId !== userId) throw notYourBooking();
      if (booking.status === BookingStatus.CANCELLED) throw bookingAlreadyCancelled();
      if (booking.event.startsAt <= new Date()) throw tooLateToCancel();

      const { count } = await tx.booking.updateMany({
        where: { id: bookingId, status: BookingStatus.CONFIRMED },
        data: { status: BookingStatus.CANCELLED, cancelledAt: new Date() },
      });
      if (count === 0) {
        // Someone cancelled it between our read and our update
        throw bookingAlreadyCancelled();
      }

      await tx.event.update({
        where: { id: booking.eventId },
        data: { seatsAvailable: { increment: booking.tickets } },
      });

      return tx.booking.findUniqueOrThrow({ where: { id: bookingId }, include: { event: true } });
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
