import { ConflictError } from '../../errors/AppError';
import { BookingStatus, type Event, type Prisma, type PrismaClient } from '../../generated/prisma/client';
import { isUuid } from '../../lib/ids';
import { isForeignKeyViolation, isUniqueConstraintViolation } from '../../lib/prismaErrors';
import { eventHasBookings, eventNotFound } from './events.errors';
import type { CreateEventInput, SearchEventsQuery, UpdateEventInput } from './events.schemas';

export type EventSearchFilters = Partial<Omit<SearchEventsQuery, 'includePast'>> & {
  includePast: boolean;
};

/** Business rules for events. Knows nothing about HTTP. */
export class EventService {
  constructor(private readonly prisma: PrismaClient) {}

  async create(input: CreateEventInput): Promise<Event> {
    try {
      return await this.prisma.event.create({ data: input });
    } catch (error) {
      throw this.translateUniqueCodeError(error, input.code);
    }
  }

  /**
   * Applies a partial update. Works on events that already started too (admins may
   * need to correct details); the schema already ensures a new startsAt is in the future.
   */
  async update(id: string, changes: UpdateEventInput): Promise<Event> {
    await this.getById(id); // 404 for unknown or malformed ids

    try {
      return await this.prisma.event.update({ where: { id }, data: changes });
    } catch (error) {
      throw this.translateUniqueCodeError(error, changes.code ?? '');
    }
  }

  /**
   * Adds seats with a single atomic UPDATE (seats = seats + n), so it can run alongside
   * bookings without losing either change. Allowed on any event, including sold-out ones.
   */
  async addSeats(id: string, seats: number): Promise<Event> {
    await this.getById(id); // 404 for unknown or malformed ids

    return this.prisma.event.update({
      where: { id },
      data: { seatsAvailable: { increment: seats } },
    });
  }

  /**
   * Deletes an event unless it still has confirmed bookings. Cancelled bookings are
   * history for an event that is going away, so they are removed with it.
   */
  async delete(id: string): Promise<void> {
    await this.getById(id); // 404 for unknown or malformed ids

    try {
      await this.prisma.$transaction(async (tx) => {
        const confirmedBookings = await tx.booking.count({
          where: { eventId: id, status: BookingStatus.CONFIRMED },
        });
        if (confirmedBookings > 0) {
          throw eventHasBookings();
        }

        await tx.booking.deleteMany({ where: { eventId: id, status: BookingStatus.CANCELLED } });
        await tx.event.delete({ where: { id } });
      });
    } catch (error) {
      // A booking made between our count and the delete is still caught by the
      // database's onDelete: Restrict rule; report it the same way
      if (isForeignKeyViolation(error)) {
        throw eventHasBookings();
      }
      throw error;
    }
  }

  /**
   * Events matching every given filter, soonest first. By default only events that
   * haven't started; includePast adds past ones (the caller decides who may ask for that).
   * Sold-out events are always included. With no filters this is the plain events list.
   */
  search(filters: EventSearchFilters): Promise<Event[]> {
    return this.prisma.event.findMany({
      where: buildSearchWhere(filters),
      orderBy: { startsAt: 'asc' },
    });
  }

  /**
   * Any logged-in user may view any event by id, including ones that already started
   * (their booking history links to them). A malformed id simply doesn't exist.
   */
  async getById(id: string): Promise<Event> {
    const event = isUuid(id) ? await this.prisma.event.findUnique({ where: { id } }) : null;

    if (!event) {
      throw eventNotFound();
    }
    return event;
  }

  /** The unique index on code is the source of truth, so concurrent creates can't both win. */
  private translateUniqueCodeError(error: unknown, code: string): unknown {
    if (isUniqueConstraintViolation(error)) {
      return new ConflictError('EVENT_CODE_TAKEN', `An event with code ${code} already exists`);
    }
    return error;
  }
}

function buildSearchWhere(filters: EventSearchFilters): Prisma.EventWhereInput {
  const { name, venue, category, dateFrom, dateTo, minPrice, maxPrice, includePast } = filters;

  // The upcoming-only rule and an explicit dateFrom both set a lower bound; the later one wins
  const now = new Date();
  const lowerBound = includePast ? dateFrom : laterOf(now, dateFrom);
  const lowerBoundIsNow = !includePast && lowerBound === now;

  return {
    ...(name && { name: { contains: escapeLikeWildcards(name), mode: 'insensitive' } }),
    ...(venue && { venue: { contains: escapeLikeWildcards(venue), mode: 'insensitive' } }),
    ...(category && { category }),
    startsAt: {
      // "Upcoming" means strictly after now; a user-given dateFrom is inclusive
      ...(lowerBound && (lowerBoundIsNow ? { gt: lowerBound } : { gte: lowerBound })),
      ...(dateTo && { lte: dateTo }),
    },
    ticketPricePaise: {
      ...(minPrice !== undefined && { gte: minPrice }),
      ...(maxPrice !== undefined && { lte: maxPrice }),
    },
  };
}

function laterOf(now: Date, other: Date | undefined): Date {
  return other && other > now ? other : now;
}

/**
 * Prisma passes `contains` straight into a SQL LIKE pattern without escaping, so a search
 * for "%" would match everything. Escape LIKE's special characters so they match literally.
 */
function escapeLikeWildcards(text: string): string {
  return text.replace(/[\\%_]/g, (character) => `\\${character}`);
}
