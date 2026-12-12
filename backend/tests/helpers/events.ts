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
