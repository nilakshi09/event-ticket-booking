import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { eventsApi } from '../api/endpoints';
import type { TicketEvent } from '../api/types';
import { TicketStack } from '../components/TicketStack';
import { Button } from '../components/ui/Button';
import { EmptyState, ErrorState } from '../components/ui/States';
import { BookingDialog } from '../features/events/BookingDialog';
import { CategoryChips } from '../features/events/CategoryChips';
import { EventTicket, EventTicketSkeleton } from '../features/events/EventTicket';
import { FilterPanel } from '../features/events/FilterPanel';
import {
  filtersFromParams,
  filtersToParams,
  hasActiveFilters,
  toEventSearch,
  type FilterValues,
} from '../features/events/filters';
import { useApiData } from '../hooks/useApiData';
import { plural } from '../lib/labels';

export function EventsPage() {
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => filtersFromParams(params), [params]);
  const { search, errors } = useMemo(() => toEventSearch(filters), [filters]);
  const hasErrors = Object.keys(errors).length > 0;

  const load = useCallback(
    () => (hasErrors ? Promise.resolve([] as TicketEvent[]) : eventsApi.search(search)),
    [search, hasErrors],
  );
  const { data: events, error, loading, reload } = useApiData(load);
  const [booking, setBooking] = useState<TicketEvent | null>(null);

  const applyFilters = (values: FilterValues) => setParams(filtersToParams(values));
  const clearFilters = () => setParams(new URLSearchParams());
  const filtering = hasActiveFilters(filters);

  return (
    <div className="flex flex-col gap-10 sm:gap-12">
      <section className="relative grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div>
          <h1 className="max-w-2xl text-5xl leading-[1.02] font-bold text-balance sm:text-6xl">Upcoming events</h1>
          <p className="mt-4 max-w-xl text-lg text-ink-muted">
            Concerts, conferences, sports and theatre. Find something you like, choose how many seats, and you're in.
          </p>
          <div className="mt-7">
            <CategoryChips
              selected={filters.category}
              onSelect={(category) => applyFilters({ ...filters, category })}
            />
          </div>
        </div>
        <div aria-hidden className="relative hidden lg:block">
          {/* A soft glow behind the illustration, the hero's only decoration */}
          <div className="absolute inset-8 rounded-full bg-accent opacity-20 blur-3xl" />
          <TicketStack className="relative w-full" />
        </div>
      </section>

      <FilterPanel key={params.toString()} initial={filters} errors={errors} onSearch={applyFilters} />

      <section aria-labelledby="results-heading" aria-busy={loading}>
        <div className="mb-5 flex items-baseline justify-between gap-4">
          <h2 id="results-heading" className="text-xl font-bold">
            {loading && !events
              ? 'Loading events'
              : hasErrors
                ? 'Check your filters'
                : !events?.length
                  ? filtering
                    ? 'No matches'
                    : 'Nothing on sale yet'
                  : plural(events.length, filtering ? 'match' : 'event on sale', filtering ? 'matches' : 'events on sale')}
          </h2>
          <p className="text-sm text-ink-faint">Soonest first</p>
        </div>

        {error ? (
          <ErrorState title="Couldn't load events" message={error.message} onRetry={reload} />
        ) : hasErrors ? (
          <EmptyState
            icon="search"
            title="Fix the highlighted filter"
            description="One of the filters above isn't valid yet. Correct it and search again."
          />
        ) : loading && !events ? (
          <div className="grid gap-6 xl:grid-cols-2" aria-hidden>
            {[0, 1, 2, 3].map((i) => (
              <EventTicketSkeleton key={i} />
            ))}
          </div>
        ) : events && events.length > 0 ? (
          <div className="grid gap-6 xl:grid-cols-2">
            {events.map((event) => (
              <EventTicket key={event.id} event={event} onBook={setBooking} />
            ))}
          </div>
        ) : filtering ? (
          <EmptyState
            icon="search"
            title="No events match these filters"
            description="Try a wider date range, a higher price limit or a different category."
            action={
              <Button variant="secondary" onClick={clearFilters}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <EmptyState
            title="No upcoming events yet"
            description="New events appear here as soon as they go on sale. Check back soon."
          />
        )}
      </section>

      <BookingDialog event={booking} onClose={() => setBooking(null)} onBooked={reload} />
    </div>
  );
}
