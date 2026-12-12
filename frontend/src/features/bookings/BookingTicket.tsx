import type { Booking } from '../../api/types';
import { Button } from '../../components/ui/Button';
import { Icon } from '../../components/ui/Icon';
import { Skeleton } from '../../components/ui/States';
import { formatEventDate, formatShortDate, hasStarted } from '../../lib/dates';
import { plural } from '../../lib/labels';
import { formatPrice } from '../../lib/money';
import { Perforation, TICKET_SHELL } from '../events/EventTicket';
import { bookingReference } from './groupBookings';

interface BookingTicketProps {
  booking: Booking;
  onCancel: (booking: Booking) => void;
}

/** A booking drawn as the ticket you hold: the event on the left, what you paid on the stub. */
export function BookingTicket({ booking, onCancel }: BookingTicketProps) {
  const cancelled = booking.status === 'CANCELLED';
  const attended = !cancelled && hasStarted(booking.event.startsAt);

  return (
    <article aria-labelledby={`booking-${booking.id}`} className={`${TICKET_SHELL} ${cancelled || attended ? 'opacity-75' : ''}`}>
      <div className="flex min-w-0 flex-1 flex-col gap-4 p-6 sm:p-7">
        <div className="flex flex-wrap items-center gap-2">
          <BookingStatus booking={booking} />
          <span className="text-xs tracking-wider text-ink-faint">Ref {bookingReference(booking.id)}</span>
        </div>
        <h3 id={`booking-${booking.id}`} className={`text-2xl leading-tight font-bold text-balance ${cancelled ? 'text-ink-muted line-through decoration-ink-faint/60' : ''}`}>
          {booking.event.name}
        </h3>
        <dl className="mt-auto grid gap-2 text-sm">
          <div className="flex items-start gap-2.5">
            <dt className="sr-only">When</dt>
            <Icon name="calendar" className="mt-0.5 size-4 shrink-0 text-ink-faint" />
            <dd>
              <time dateTime={booking.event.startsAt}>{formatEventDate(booking.event.startsAt)}</time>
            </dd>
          </div>
          <div className="flex items-start gap-2.5">
            <dt className="sr-only">Where</dt>
            <Icon name="pin" className="mt-0.5 size-4 shrink-0 text-ink-faint" />
            <dd className="text-ink-muted">{booking.event.venue}</dd>
          </div>
        </dl>
      </div>

      <Perforation />

      <div className="flex flex-col justify-between gap-5 bg-raised/60 p-6 sm:w-56 sm:p-7">
        <div>
          <p className="text-sm text-ink-muted">{plural(booking.tickets, 'ticket')}</p>
          <p className="mt-1 font-display text-3xl leading-none font-bold tabular-nums">{formatPrice(booking.totalPricePaise)}</p>
          {booking.unitPricePaise > 0 && booking.tickets > 1 && (
            <p className="mt-1.5 text-xs text-ink-faint">{formatPrice(booking.unitPricePaise)} each</p>
          )}
          <p className="mt-3 text-xs text-ink-faint">
            {cancelled && booking.cancelledAt
              ? `Cancelled on ${formatShortDate(booking.cancelledAt)}`
              : `Booked on ${formatShortDate(booking.bookedAt)}`}
          </p>
        </div>
        {booking.canCancel && (
          <Button variant="danger" size="sm" onClick={() => onCancel(booking)} aria-label={`Cancel booking for ${booking.event.name}`} className="w-full">
            Cancel booking
          </Button>
        )}
      </div>
    </article>
  );
}

function BookingStatus({ booking }: { booking: Booking }) {
  if (booking.status === 'CANCELLED') {
    return <span className="rounded-full bg-danger/12 px-3 py-1 text-xs font-bold text-danger">Cancelled</span>;
  }
  if (hasStarted(booking.event.startsAt)) {
    return <span className="rounded-full bg-raised px-3 py-1 text-xs font-bold text-ink-muted">Event started</span>;
  }
  return <span className="rounded-full bg-success/12 px-3 py-1 text-xs font-bold text-success">Confirmed</span>;
}

export function BookingTicketSkeleton() {
  return (
    <div className={TICKET_SHELL}>
      <div className="flex flex-1 flex-col gap-4 p-6 sm:p-7">
        <Skeleton className="h-6 w-28 rounded-full" />
        <Skeleton className="h-7 w-2/3" />
        <div className="mt-6 grid gap-2.5">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-4 w-40" />
        </div>
      </div>
      <Perforation />
      <div className="flex flex-col gap-3 bg-raised/60 p-6 sm:w-56 sm:p-7">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-8 w-28" />
        <Skeleton className="mt-auto h-9 w-full rounded-full" />
      </div>
    </div>
  );
}
