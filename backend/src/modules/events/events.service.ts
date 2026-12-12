import type { Event, PrismaClient } from '../../generated/prisma/client';
import type { CreateEventInput } from './events.schemas';

/** Business rules for events. Knows nothing about HTTP. */
export class EventService {
  constructor(private readonly prisma: PrismaClient) {}

  create(input: CreateEventInput): Promise<Event> {
    return this.prisma.event.create({ data: input });
  }
}
