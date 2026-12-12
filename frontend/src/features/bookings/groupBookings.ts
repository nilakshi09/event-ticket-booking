import type { Booking } from '../../api/types';
import { hasStarted } from '../../lib/dates';

/**
 * Splits bookings into what's still ahead (confirmed, event not started; soonest first)
 * and history (started or cancelled; most recent event first).
 */
export function groupBookings(bookings: Booking[], now = new Date()) {
  const upcoming: Booking[] = [];
  const history: Booking[] = [];

  for (const booking of bookings) {
    const ahead = booking.status === 'CONFIRMED' && !hasStarted(booking.event.startsAt, now);
    (ahead ? upcoming : history).push(booking);
  }

  const byStart = (a: Booking, b: Booking) => a.event.startsAt.localeCompare(b.event.startsAt);
  upcoming.sort(byStart);
  history.sort((a, b) => byStart(b, a));
  return { upcoming, history };
}

/** A short, readable booking reference taken from the booking id, e.g. "7F3A9C21". */
export function bookingReference(id: string): string {
  return id.replace(/-/g, '').slice(0, 8).toUpperCase();
}
