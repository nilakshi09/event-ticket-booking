import { z } from 'zod';
import { ConflictError, NotFoundError } from '../../errors/AppError';
import type { Event, PrismaClient } from '../../generated/prisma/client';
import { isUniqueConstraintViolation } from '../../lib/prismaErrors';
import type { CreateEventInput } from './events.schemas';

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
