import type { EventCategory, PrismaClient } from '../generated/prisma/client';

interface DemoEvent {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  /** Days from today, and the local start time in India (IST, UTC+05:30). */
  inDays: number;
  istTime: string;
  ticketPricePaise: number;
  seatsAvailable: number;
}

/** Realistic sample events, so a fresh install shows every part of the app. */
export const DEMO_EVENTS: readonly DemoEvent[] = [
  { code: 'INDIE-LIVE', name: 'Indie Night Live', venue: 'Brilliant Convention Centre, Indore', category: 'CONCERT', inDays: 9, istTime: '19:30', ticketPricePaise: 49900, seatsAvailable: 120 },
  { code: 'DEVFEST-CI', name: 'DevFest Central India', venue: 'IIM Indore Auditorium', category: 'CONFERENCE', inDays: 16, istTime: '09:30', ticketPricePaise: 0, seatsAvailable: 300 },
  { code: 'MPL-T20-FINAL', name: 'MP League T20 Final', venue: 'Holkar Cricket Stadium, Indore', category: 'SPORTS', inDays: 23, istTime: '19:00', ticketPricePaise: 79900, seatsAvailable: 6 },
  { code: 'HAMLET-HIN', name: 'Hamlet, in Hindustani', venue: 'Prithvi Theatre, Mumbai', category: 'THEATRE', inDays: 30, istTime: '18:00', ticketPricePaise: 65000, seatsAvailable: 90 },
  { code: 'SUFI-LAKE', name: 'Sufi Night by the Lake', venue: 'Upper Lake, Bhopal', category: 'CONCERT', inDays: 37, istTime: '20:00', ticketPricePaise: 120000, seatsAvailable: 80 },
  { code: 'COMEDY-MIC', name: 'Comedy Open Mic', venue: 'The Social, Indore', category: 'OTHER', inDays: 12, istTime: '20:30', ticketPricePaise: 29900, seatsAvailable: 60 },
];

const IST_OFFSET_MINUTES = 5 * 60 + 30;

function startsAt({ inDays, istTime }: DemoEvent, today: Date): Date {
  const [hours, minutes] = istTime.split(':').map(Number);
  const utcMinutes = hours * 60 + minutes - IST_OFFSET_MINUTES;
  return new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + inDays, 0, utcMinutes),
  );
}

/**
 * Creates any demo events that don't exist yet. Existing ones (matched by code) are left
 * exactly as they are, so running it again never undoes bookings or admin edits.
 */
export async function seedDemoEvents(prisma: PrismaClient, today = new Date()): Promise<void> {
  for (const event of DEMO_EVENTS) {
    const { inDays: _inDays, istTime: _istTime, ...fields } = event;
    await prisma.event.upsert({
      where: { code: event.code },
      create: { ...fields, startsAt: startsAt(event, today) },
      update: {},
    });
  }
}
