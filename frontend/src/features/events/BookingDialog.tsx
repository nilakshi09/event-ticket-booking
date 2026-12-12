import { useEffect, useState, type FormEvent } from 'react';
import { ApiError } from '../../api/client';
import { bookingsApi } from '../../api/endpoints';
import type { TicketEvent } from '../../api/types';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Icon } from '../../components/ui/Icon';
import { useToast } from '../../components/Toast';
import { formatEventDate } from '../../lib/dates';
import { plural } from '../../lib/labels';
import { formatPrice } from '../../lib/money';

/** Keeps the picker sensible for big events; the API still enforces the real seat limit. */
const MAX_TICKETS_PER_BOOKING = 10;

interface BookingDialogProps {
  event: TicketEvent | null;
  onClose: () => void;
  onBooked: () => void;
}

export function BookingDialog({ event, onClose, onBooked }: BookingDialogProps) {
  const toast = useToast();
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setTickets(1);
    setError(null);
  }, [event?.id]);

  if (!event) {
    return (
      <Dialog open={false} title="" onClose={onClose}>
        {null}
      </Dialog>
    );
  }

  const maxTickets = Math.min(event.seatsAvailable, MAX_TICKETS_PER_BOOKING);
  const total = event.ticketPricePaise * tickets;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!event) return;
    setBusy(true);
    setError(null);
    try {
      await bookingsApi.book(event.id, tickets);
      toast('success', `Booked ${plural(tickets, 'ticket')} for ${event.name}`);
      onBooked();
      onClose();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Something went wrong');
      // Seats may have changed under us (someone else booked); refresh the list behind the dialog
      if (caught instanceof ApiError && caught.status === 409) onBooked();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open
      title={event.name}
      onClose={onClose}
      description={
        <div className="grid gap-1.5">
          <span className="flex items-center gap-2">
            <Icon name="calendar" className="size-4 shrink-0" /> {formatEventDate(event.startsAt)}
          </span>
          <span className="flex items-center gap-2">
            <Icon name="pin" className="size-4 shrink-0" /> {event.venue}
          </span>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        {error && <Alert>{error}</Alert>}
        <fieldset className="rounded-xl border border-line bg-canvas/50 p-4">
          <legend className="sr-only">Number of tickets</legend>
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="font-bold">Tickets</p>
              <p className="mt-0.5 text-sm text-ink-muted">
                {formatPrice(event.ticketPricePaise)}
                {event.ticketPricePaise > 0 && ' each'}, {plural(event.seatsAvailable, 'seat')} left
              </p>
            </div>
            <div className="flex items-center gap-2">
              <StepButton label="One fewer ticket" onClick={() => setTickets((n) => n - 1)} disabled={tickets <= 1}>
                −
              </StepButton>
              <output aria-live="polite" aria-label="Tickets selected" className="w-10 text-center font-display text-2xl font-bold tabular-nums">
                {tickets}
              </output>
              <StepButton label="One more ticket" onClick={() => setTickets((n) => n + 1)} disabled={tickets >= maxTickets}>
                +
              </StepButton>
            </div>
          </div>
          {tickets >= maxTickets && maxTickets === MAX_TICKETS_PER_BOOKING && (
            <p className="mt-3 text-xs text-ink-faint">Up to {MAX_TICKETS_PER_BOOKING} tickets per booking.</p>
          )}
        </fieldset>
        <div className="flex items-baseline justify-between border-t border-dashed border-line-strong pt-5">
          <span className="text-ink-muted">Total</span>
          <span className="font-display text-3xl font-bold tabular-nums">{formatPrice(total)}</span>
        </div>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" busy={busy}>
            Book {plural(tickets, 'ticket')}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

function StepButton({ label, children, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      {...rest}
      className="grid size-10 place-items-center rounded-full border border-line-strong text-xl leading-none transition hover:border-ink-faint hover:bg-raised disabled:pointer-events-none disabled:opacity-35"
    >
      {children}
    </button>
  );
}
