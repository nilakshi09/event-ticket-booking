import type { TicketEvent } from '../../api/types';
import { Button } from '../../components/ui/Button';
import { Icon } from '../../components/ui/Icon';
import { Skeleton } from '../../components/ui/States';
import { formatEventDate, hasStarted } from '../../lib/dates';
import { categoryLabel, plural } from '../../lib/labels';
import { formatPrice } from '../../lib/money';

/** At or below this, the card nudges people that seats are going. */
const FEW_SEATS = 10;

interface EventTicketProps {
  event: TicketEvent;
  onBook: (event: TicketEvent) => void;
}

/**
 * An event drawn as a ticket: details on the left, a tear-off stub on the right with the
 * price and the Book button, separated by a perforation. On phones the stub sits below.
 */
export function EventTicket({ event, onBook }: EventTicketProps) {
  const soldOut = event.seatsAvailable === 0;
  const started = hasStarted(event.startsAt);
  const unavailableReason = started ? 'Already started' : soldOut ? 'Sold out' : null;
  const fewSeatsLeft = !unavailableReason && event.seatsAvailable <= FEW_SEATS;

  return (
    <article aria-labelledby={`event-${event.id}`} className={`${TICKET_SHELL} transition duration-200 ease-out hover:-translate-y-0.5 hover:border-line-strong hover:shadow-lift`}>
      <div className="flex min-w-0 flex-1 flex-col gap-4 p-6 sm:p-7">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-raised px-3 py-1 text-xs font-bold text-ink-muted">{categoryLabel(event.category)}</span>
          {fewSeatsLeft && (
            <span className="rounded-full bg-accent-to/12 px-3 py-1 text-xs font-bold text-[#f9a8d4]">
              {event.seatsAvailable === 1 ? 'Last seat' : 'Selling fast'}
            </span>
          )}
        </div>
        <h2 id={`event-${event.id}`} className="text-2xl leading-tight font-bold text-balance">
          {event.name}
        </h2>
        <dl className="mt-auto grid gap-2 text-sm">
          <div className="flex items-start gap-2.5">
            <dt className="sr-only">When</dt>
            <Icon name="calendar" className="mt-0.5 size-4 shrink-0 text-ink-faint" />
            <dd>
              <time dateTime={event.startsAt}>{formatEventDate(event.startsAt)}</time>
            </dd>
          </div>
          <div className="flex items-start gap-2.5">
            <dt className="sr-only">Where</dt>
            <Icon name="pin" className="mt-0.5 size-4 shrink-0 text-ink-faint" />
            <dd className="text-ink-muted">{event.venue}</dd>
          </div>
        </dl>
      </div>

      <Perforation />

      <div className={STUB}>
        <div>
          <p className="font-display text-3xl leading-none font-bold tabular-nums">{formatPrice(event.ticketPricePaise)}</p>
          {event.ticketPricePaise > 0 && <p className="mt-1.5 text-xs text-ink-faint">per ticket</p>}
          <p className={`mt-3 flex items-center gap-1.5 text-sm ${soldOut ? 'text-danger' : 'text-ink-muted'}`}>
            <Icon name="seat" className="size-4 shrink-0" />
            {soldOut ? 'No seats left' : `${plural(event.seatsAvailable, 'seat')} left`}
          </p>
        </div>
        <div className="flex flex-col gap-2.5">
          <Button
            variant={unavailableReason ? 'secondary' : 'primary'}
            onClick={() => onBook(event)}
            disabled={unavailableReason !== null}
            aria-label={unavailableReason ? `${event.name}: ${unavailableReason}` : `Book tickets for ${event.name}`}
            className="w-full"
          >
            {unavailableReason ?? 'Book'}
          </Button>
          <p className="text-center text-xs tracking-wider text-ink-faint">{event.code}</p>
        </div>
      </div>
    </article>
  );
}

export const TICKET_SHELL = 'group flex flex-col overflow-hidden rounded-2xl border border-line/70 bg-surface shadow-card sm:flex-row';
const STUB = 'flex flex-col justify-between gap-5 bg-raised/60 p-6 sm:w-52 sm:p-7';

/** A ticket-shaped placeholder shown while events load. */
export function EventTicketSkeleton() {
  return (
    <div className={TICKET_SHELL}>
      <div className="flex flex-1 flex-col gap-4 p-6 sm:p-7">
        <Skeleton className="h-6 w-24 rounded-full" />
        <Skeleton className="h-7 w-3/4" />
        <div className="mt-6 grid gap-2.5">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-4 w-40" />
        </div>
      </div>
      <Perforation />
      <div className={STUB}>
        <Skeleton className="h-8 w-28" />
        <Skeleton className="h-11 w-full rounded-full" />
      </div>
    </div>
  );
}

/**
 * The perforation between ticket and stub: a dashed line with a half-circle notch at each
 * end. The notches are circles in the page colour with the card's border, so they read as
 * holes punched through the card.
 */
export function Perforation() {
  const notch = 'size-6 shrink-0 rounded-full border border-line/70 bg-canvas';
  return (
    <div aria-hidden className="relative flex shrink-0 items-center sm:flex-col">
      <span className={`${notch} absolute top-1/2 -left-3 -translate-y-1/2 sm:static sm:-mt-3 sm:translate-y-0`} />
      <span className="w-full border-t-2 border-dashed border-line-strong sm:w-0 sm:flex-1 sm:border-t-0 sm:border-l-2" />
      <span className={`${notch} absolute top-1/2 -right-3 -translate-y-1/2 sm:static sm:-mb-3 sm:translate-y-0`} />
    </div>
  );
}
