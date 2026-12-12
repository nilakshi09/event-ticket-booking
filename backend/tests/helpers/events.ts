import type { EventCategory } from '../../src/generated/prisma/client';
import { prisma } from '../../src/lib/prisma';

const DAY_MS = 24 * 60 * 60 * 1000;

/** An ISO date-time the given number of days from now (negative = in the past). */
export function daysFromNow(days: number): string {
  return new Date(Date.now() + days * DAY_MS).toISOString();
}

let codeCounter = 0;

/** Valid input for creating an event; override any field per test. */
export function buildEventInput(overrides: Record<string, unknown> = {}) {
  codeCounter += 1;
  return {
    code: `EVT-${String(codeCounter).padStart(3, '0')}`,
    name: 'Indie Night Live',
    venue: 'Brilliant Convention Centre, Indore',
    category: 'CONCERT',
    startsAt: daysFromNow(30),
    ticketPricePaise: 49900,
    seatsAvailable: 100,
    ...overrides,
  };
}

/**
 * Inserts an event straight into the database, skipping the API's rules.
 * Needed for states the API won't create, such as events that have already started.
 */
export function insertEvent(overrides: Record<string, unknown> = {}) {
  const input = buildEventInput(overrides);
  return prisma.event.create({
    data: {
      code: input.code,
      name: input.name,
      venue: input.venue,
      category: input.category as EventCategory,
      startsAt: new Date(input.startsAt),
      ticketPricePaise: input.ticketPricePaise,
      seatsAvailable: input.seatsAvailable,
    },
  });
}
