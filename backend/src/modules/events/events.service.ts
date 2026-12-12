import { ConflictError } from '../../errors/AppError';
import type { Event, PrismaClient } from '../../generated/prisma/client';
import { isUniqueConstraintViolation } from '../../lib/prismaErrors';
import type { CreateEventInput } from './events.schemas';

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

  /** The unique index on code is the source of truth, so concurrent creates can't both win. */
  private translateUniqueCodeError(error: unknown, code: string): unknown {
    if (isUniqueConstraintViolation(error)) {
      return new ConflictError('EVENT_CODE_TAKEN', `An event with code ${code} already exists`);
    }
    return error;
  }
}
