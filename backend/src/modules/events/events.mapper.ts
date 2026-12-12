import type { Event } from '../../generated/prisma/client';

/** The event as the API exposes it: dates as ISO strings (UTC), no internal timestamps. */
export interface EventResponse {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: Event['category'];
  startsAt: string;
  ticketPricePaise: number;
  seatsAvailable: number;
}

export function toEventResponse(event: Event): EventResponse {
  return {
    id: event.id,
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: event.startsAt.toISOString(),
    ticketPricePaise: event.ticketPricePaise,
    seatsAvailable: event.seatsAvailable,
  };
}
