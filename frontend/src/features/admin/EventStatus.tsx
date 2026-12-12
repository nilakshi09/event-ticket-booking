import type { TicketEvent } from '../../api/types';
import { hasStarted } from '../../lib/dates';

type Status = 'started' | 'soldOut' | 'onSale';

export function eventStatus(event: TicketEvent, now = new Date()): Status {
  if (hasStarted(event.startsAt, now)) return 'started';
  if (event.seatsAvailable === 0) return 'soldOut';
  return 'onSale';
}

const STYLES: Record<Status, { label: string; className: string }> = {
  onSale: { label: 'On sale', className: 'bg-success/12 text-success' },
  soldOut: { label: 'Sold out', className: 'bg-danger/12 text-danger' },
  started: { label: 'Started', className: 'bg-raised text-ink-faint' },
};

export function EventStatusBadge({ event }: { event: TicketEvent }) {
  const { label, className } = STYLES[eventStatus(event)];
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap ${className}`}>{label}</span>;
}
