import { describe, expect, it } from 'vitest';
import type { Booking } from '../../api/types';
import { bookingReference, groupBookings } from './groupBookings';

const now = new Date('2027-03-01T00:00:00Z');

function booking(id: string, startsAt: string, status: Booking['status'] = 'CONFIRMED'): Booking {
  return {
    id,
    eventId: `event-${id}`,
    tickets: 1,
    unitPricePaise: 100,
    totalPricePaise: 100,
    status,
    bookedAt: '2027-01-01T00:00:00Z',
    cancelledAt: status === 'CANCELLED' ? '2027-01-02T00:00:00Z' : null,
    canCancel: status === 'CONFIRMED',
    event: { id: `event-${id}`, code: 'X', name: id, venue: 'V', startsAt },
  };
}

describe('groupBookings', () => {
  it('puts confirmed bookings for future events in upcoming, soonest first', () => {
    const { upcoming } = groupBookings(
      [booking('later', '2027-05-01T00:00:00Z'), booking('sooner', '2027-04-01T00:00:00Z')],
      now,
    );

    expect(upcoming.map((b) => b.id)).toEqual(['sooner', 'later']);
  });

  it('puts cancelled bookings and events that already started in history, latest first', () => {
    const { upcoming, history } = groupBookings(
      [
        booking('past', '2027-02-01T00:00:00Z'),
        booking('cancelled-future', '2027-06-01T00:00:00Z', 'CANCELLED'),
        booking('older-past', '2027-01-15T00:00:00Z'),
      ],
      now,
    );

    expect(upcoming).toEqual([]);
    expect(history.map((b) => b.id)).toEqual(['cancelled-future', 'past', 'older-past']);
  });
});

describe('bookingReference', () => {
  it('turns a uuid into a short uppercase reference', () => {
    expect(bookingReference('7f3a9c21-1b2c-4d5e-8f90-123456789abc')).toBe('7F3A9C21');
  });
});
