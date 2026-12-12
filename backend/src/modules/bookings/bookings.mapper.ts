import { BookingStatus, type Booking, type Event } from '../../generated/prisma/client';

export type BookingWithEvent = Booking & { event: Event };

/** A booking as the API exposes it, with just enough of the event to display it. */
export interface BookingResponse {
  id: string;
  eventId: string;
  tickets: number;
  unitPricePaise: number;
  totalPricePaise: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  /** Confirmed and the event hasn't started yet, so the UI can show a Cancel button. */
  canCancel: boolean;
  event: {
    id: string;
    code: string;
    name: string;
    venue: string;
    startsAt: string;
  };
}

export function toBookingResponse(booking: BookingWithEvent, now = new Date()): BookingResponse {
  const { event } = booking;
  return {
    id: booking.id,
    eventId: booking.eventId,
    tickets: booking.tickets,
    unitPricePaise: booking.unitPricePaise,
    totalPricePaise: booking.totalPricePaise,
    status: booking.status,
    bookedAt: booking.bookedAt.toISOString(),
    cancelledAt: booking.cancelledAt?.toISOString() ?? null,
    canCancel: booking.status === BookingStatus.CONFIRMED && event.startsAt > now,
    event: {
      id: event.id,
      code: event.code,
      name: event.name,
      venue: event.venue,
      startsAt: event.startsAt.toISOString(),
    },
  };
}
