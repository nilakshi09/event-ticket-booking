import type { Event, EventCategory, PrismaClient } from '../../generated/prisma/client';

export interface CreateEventInput {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: Date;
  ticketPricePaise: number;
  seatsAvailable: number;
}

/** Business rules for events. Knows nothing about HTTP. */
export class EventService {
  constructor(private readonly prisma: PrismaClient) {}

  create(input: CreateEventInput): Promise<Event> {
    return this.prisma.event.create({ data: input });
  }
}
