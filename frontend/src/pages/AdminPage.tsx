import { useCallback, useMemo, useState } from 'react';
import { eventsApi } from '../api/endpoints';
import type { TicketEvent } from '../api/types';
import { Button } from '../components/ui/Button';
import { Icon } from '../components/ui/Icon';
import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/States';
import { TextField } from '../components/ui/TextField';
import { Toggle } from '../components/ui/Toggle';
import { AddSeatsDialog } from '../features/admin/AddSeatsDialog';
import { DeleteEventDialog } from '../features/admin/DeleteEventDialog';
import { EventFormDialog } from '../features/admin/EventFormDialog';
import { eventStatus, EventStatusBadge } from '../features/admin/EventStatus';
import { useApiData } from '../hooks/useApiData';
import { formatEventDate } from '../lib/dates';
import { categoryLabel, plural } from '../lib/labels';
import { formatPrice } from '../lib/money';

export function AdminPage() {
  const [includePast, setIncludePast] = useState(false);
  const [query, setQuery] = useState('');
  const load = useCallback(() => eventsApi.search({ includePast }), [includePast]);
  const { data: events, error, loading, reload } = useApiData(load);

  const [editing, setEditing] = useState<TicketEvent | 'new' | null>(null);
  const [addingSeats, setAddingSeats] = useState<TicketEvent | null>(null);
  const [deleting, setDeleting] = useState<TicketEvent | null>(null);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!events || !needle) return events;
    return events.filter((e) => e.name.toLowerCase().includes(needle) || e.code.toLowerCase().includes(needle));
  }, [events, query]);

  const actions = { onEdit: setEditing, onAddSeats: setAddingSeats, onDelete: setDeleting };

  return (
    <div className="flex flex-col gap-8 sm:gap-10">
      <PageHeader
        title="Manage events"
        description="Create events, keep their details up to date and add seats when demand grows."
        actions={
          <Button onClick={() => setEditing('new')}>
            <Icon name="plus" className="size-4" />
            New event
          </Button>
        }
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <TextField
          label="Find an event"
          hideLabel
          placeholder="Search by name or code"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="sm:w-80"
        />
        <div className="flex items-center justify-between gap-6 sm:justify-end">
          <span className="text-sm text-ink-faint">{visible ? plural(visible.length, 'event') : ' '}</span>
          <Toggle label="Show past events" checked={includePast} onChange={setIncludePast} />
        </div>
      </div>

      {error ? (
        <ErrorState title="Couldn't load events" message={error.message} onRetry={reload} />
      ) : loading && !events ? (
        <LoadingRows />
      ) : visible && visible.length > 0 ? (
        <>
          <EventTable events={visible} {...actions} />
          <EventCards events={visible} {...actions} />
        </>
      ) : query ? (
        <EmptyState icon="search" title="No events match your search" description="Check the spelling, or search by the event code." />
      ) : (
        <EmptyState
          title={includePast ? 'No events yet' : 'No upcoming events'}
          description="Create your first event and it goes on sale straight away."
          action={
            <Button onClick={() => setEditing('new')}>
              <Icon name="plus" className="size-4" />
              New event
            </Button>
          }
        />
      )}

      <EventFormDialog target={editing} onClose={() => setEditing(null)} onSaved={reload} />
      <AddSeatsDialog event={addingSeats} onClose={() => setAddingSeats(null)} onSaved={reload} />
      <DeleteEventDialog event={deleting} onClose={() => setDeleting(null)} onDeleted={reload} />
    </div>
  );
}

interface RowActions {
  onEdit: (event: TicketEvent) => void;
  onAddSeats: (event: TicketEvent) => void;
  onDelete: (event: TicketEvent) => void;
}

/** Desktop: one row per event. */
function EventTable({ events, onEdit, onAddSeats, onDelete }: { events: TicketEvent[] } & RowActions) {
  return (
    <div className="hidden overflow-hidden rounded-2xl border border-line/70 bg-surface shadow-card lg:block">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-line bg-raised/60 text-xs text-ink-muted">
          <tr>
            <th scope="col" className="px-6 py-4 font-bold">Event</th>
            <th scope="col" className="px-6 py-4 font-bold">Starts</th>
            <th scope="col" className="hidden px-6 py-4 font-bold xl:table-cell">Category</th>
            <th scope="col" className="px-6 py-4 text-right font-bold">Price</th>
            <th scope="col" className="px-6 py-4 text-right font-bold">Seats</th>
            <th scope="col" className="px-6 py-4 font-bold">Status</th>
            <th scope="col" className="px-6 py-4 text-right font-bold">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {events.map((event) => {
            const started = eventStatus(event) === 'started';
            return (
              <tr key={event.id} className={`align-middle transition-colors duration-150 hover:bg-raised/50 ${started ? 'text-ink-muted' : ''}`}>
                <td className="px-6 py-5">
                  <p className={`text-base leading-snug font-bold ${started ? '' : 'text-ink'}`}>{event.name}</p>
                  <p className="mt-1.5 text-xs tracking-wider text-ink-faint">{event.code}</p>
                </td>
                <td className="px-6 py-5 whitespace-nowrap">
                  <time dateTime={event.startsAt}>{formatEventDate(event.startsAt)}</time>
                </td>
                <td className="hidden px-6 py-5 xl:table-cell">{categoryLabel(event.category)}</td>
                <td className="px-6 py-5 text-right whitespace-nowrap tabular-nums">{formatPrice(event.ticketPricePaise)}</td>
                <td className="px-6 py-5 text-right tabular-nums">{event.seatsAvailable}</td>
                <td className="px-6 py-5">
                  <EventStatusBadge event={event} />
                </td>
                <td className="px-6 py-5">
                  <RowButtons event={event} onEdit={onEdit} onAddSeats={onAddSeats} onDelete={onDelete} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Phones and tablets: the same information as cards, since a table would overflow. */
function EventCards({ events, onEdit, onAddSeats, onDelete }: { events: TicketEvent[] } & RowActions) {
  return (
    <ul className="grid gap-4 md:grid-cols-2 lg:hidden">
      {events.map((event) => (
        <li key={event.id} className="flex flex-col rounded-2xl border border-line/70 bg-surface p-5 shadow-card">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-display text-lg leading-tight font-bold">{event.name}</p>
              <p className="mt-1 text-xs tracking-wider text-ink-faint">{event.code}</p>
            </div>
            <EventStatusBadge event={event} />
          </div>
          <dl className="mt-4 mb-5 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            <div className="col-span-2">
              <dt className="text-ink-faint">Starts</dt>
              <dd><time dateTime={event.startsAt}>{formatEventDate(event.startsAt)}</time></dd>
            </div>
            <div>
              <dt className="text-ink-faint">Price</dt>
              <dd className="tabular-nums">{formatPrice(event.ticketPricePaise)}</dd>
            </div>
            <div>
              <dt className="text-ink-faint">Seats left</dt>
              <dd className="tabular-nums">{event.seatsAvailable}</dd>
            </div>
          </dl>
          <div className="mt-auto border-t border-line/70 pt-4">
            <RowButtons event={event} onEdit={onEdit} onAddSeats={onAddSeats} onDelete={onDelete} stretch />
          </div>
        </li>
      ))}
    </ul>
  );
}

function RowButtons({ event, onEdit, onAddSeats, onDelete, stretch = false }: { event: TicketEvent; stretch?: boolean } & RowActions) {
  return (
    <div className={`flex gap-2 ${stretch ? '' : 'justify-end'}`}>
      <Button variant="secondary" size="sm" onClick={() => onEdit(event)} className={stretch ? 'flex-1' : ''} aria-label={`Edit ${event.name}`}>
        <Icon name="edit" className="size-3.5" />
        Edit
      </Button>
      <Button variant="secondary" size="sm" onClick={() => onAddSeats(event)} className={stretch ? 'flex-1' : ''} aria-label={`Add seats to ${event.name}`}>
        <Icon name="seat" className="size-3.5" />
        Seats
      </Button>
      <Button variant="danger" size="sm" onClick={() => onDelete(event)} aria-label={`Delete ${event.name}`} className="px-3">
        <Icon name="trash" className="size-4" />
      </Button>
    </div>
  );
}

function LoadingRows() {
  return (
    <div className="flex flex-col gap-3" aria-label="Loading events">
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-20 w-full rounded-2xl" />
      ))}
    </div>
  );
}
