import { z } from 'zod';
import { ConflictError, NotFoundError } from '../../errors/AppError';
import type { Event, PrismaClient } from '../../generated/prisma/client';
import { isUniqueConstraintViolation } from '../../lib/prismaErrors';
import type { CreateEventInput, UpdateEventInput } from './events.schemas';

const uuidSchema = z.uuid();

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

  async delete(id: string): Promise<void> {
    await this.getById(id); // 404 for unknown or malformed ids

    await this.prisma.event.delete({ where: { id } });
  }

  /**
   * Events in date order, soonest first. By default only those that haven't started;
   * includePast adds past ones (the caller decides who may ask for that).
   * Sold-out events are always included.
   */
  list(options: { includePast: boolean }): Promise<Event[]> {
    return this.prisma.event.findMany({
      where: options.includePast ? {} : { startsAt: { gt: new Date() } },
      orderBy: { startsAt: 'asc' },
    });
  }

  /**
   * Any logged-in user may view any event by id, including ones that already started
   * (their booking history links to them). A malformed id simply doesn't exist.
   */
  async getById(id: string): Promise<Event> {
    const event = uuidSchema.safeParse(id).success
      ? await this.prisma.event.findUnique({ where: { id } })
      : null;

    if (!event) {
      throw new NotFoundError('EVENT_NOT_FOUND', 'Event not found');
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
