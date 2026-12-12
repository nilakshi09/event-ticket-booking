import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { bookingsApi } from '../api/endpoints';
import type { Booking } from '../api/types';
import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState, ErrorState } from '../components/ui/States';
import { BookingTicket, BookingTicketSkeleton } from '../features/bookings/BookingTicket';
import { CancelBookingDialog } from '../features/bookings/CancelBookingDialog';
import { groupBookings } from '../features/bookings/groupBookings';
import { useApiData } from '../hooks/useApiData';
import { plural } from '../lib/labels';

const loadMyBookings = () => bookingsApi.mine();

export function MyBookingsPage() {
  const { data: bookings, error, loading, reload } = useApiData(loadMyBookings);
  const [cancelling, setCancelling] = useState<Booking | null>(null);
  const groups = useMemo(() => (bookings ? groupBookings(bookings) : null), [bookings]);

  return (
    <div className="flex flex-col gap-10 sm:gap-12">
      <PageHeader title="My bookings" description="Every ticket you've booked, with what you paid. Cancel any time before the event starts." />

      {error ? (
        <ErrorState title="Couldn't load your bookings" message={error.message} onRetry={reload} />
      ) : loading && !groups ? (
        <div className="grid gap-6 xl:grid-cols-2" aria-label="Loading bookings">
          <BookingTicketSkeleton />
          <BookingTicketSkeleton />
        </div>
      ) : groups && bookings && bookings.length > 0 ? (
        <>
          <BookingSection
            title="Upcoming"
            count={groups.upcoming.length}
            empty="Nothing coming up. Your next booking will appear here."
            bookings={groups.upcoming}
            onCancel={setCancelling}
          />
          {groups.history.length > 0 && (
            <BookingSection title="Past and cancelled" count={groups.history.length} bookings={groups.history} onCancel={setCancelling} />
          )}
        </>
      ) : (
        <EmptyState
          title="No bookings yet"
          description="When you book tickets for an event, they'll show up here."
          action={
            <Link to="/" className="inline-flex h-11 items-center rounded-full bg-accent px-5 text-sm font-bold text-white shadow-glow transition hover:-translate-y-px hover:brightness-110">
              Browse events
            </Link>
          }
        />
      )}

      <CancelBookingDialog booking={cancelling} onClose={() => setCancelling(null)} onCancelled={reload} />
    </div>
  );
}

interface BookingSectionProps {
  title: string;
  count: number;
  bookings: Booking[];
  empty?: string;
  onCancel: (booking: Booking) => void;
}

function BookingSection({ title, count, bookings, empty, onCancel }: BookingSectionProps) {
  const id = `section-${title.toLowerCase().replace(/\W+/g, '-')}`;
  return (
    <section aria-labelledby={id}>
      <div className="mb-5 flex items-baseline justify-between gap-4">
        <h2 id={id} className="text-xl font-bold">
          {title}
        </h2>
        <span className="text-sm text-ink-faint">{plural(count, 'booking')}</span>
      </div>
      {bookings.length > 0 ? (
        <div className="grid gap-6 xl:grid-cols-2">
          {bookings.map((booking) => (
            <BookingTicket key={booking.id} booking={booking} onCancel={onCancel} />
          ))}
        </div>
      ) : (
        <p className="rounded-2xl border border-dashed border-line-strong px-6 py-8 text-center text-ink-muted">{empty}</p>
      )}
    </section>
  );
}
