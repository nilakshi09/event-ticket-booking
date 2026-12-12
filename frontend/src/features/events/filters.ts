import type { EventSearch } from '../../api/endpoints';
import { EVENT_CATEGORIES, type EventCategory } from '../../api/types';
import { endOfLocalDay, startOfLocalDay } from '../../lib/dates';
import { rupeesToPaise } from '../../lib/money';

/** What the filter form holds: plain strings, as typed, in the user's own units. */
export interface FilterValues {
  name: string;
  venue: string;
  category: string;
  from: string; // YYYY-MM-DD, a local day
  to: string;
  minPrice: string; // rupees
  maxPrice: string;
}

export const EMPTY_FILTERS: FilterValues = {
  name: '',
  venue: '',
  category: '',
  from: '',
  to: '',
  minPrice: '',
  maxPrice: '',
};

export type FilterErrors = Partial<Record<keyof FilterValues, string>>;

/**
 * Turns the form into an API search: local days become UTC boundaries (the whole of
 * each chosen day in the user's timezone) and rupees become paise. Problems the user
 * can fix are returned per field instead of being sent to the server.
 */
export function toEventSearch(values: FilterValues): { search: EventSearch; errors: FilterErrors } {
  const errors: FilterErrors = {};
  const search: EventSearch = {
    name: values.name.trim() || undefined,
    venue: values.venue.trim() || undefined,
  };

  if (values.category) {
    if ((EVENT_CATEGORIES as readonly string[]).includes(values.category)) {
      search.category = values.category as EventCategory;
    } else {
      errors.category = 'Choose a category from the list';
    }
  }

  if (values.from) {
    search.dateFrom = startOfLocalDay(values.from) ?? undefined;
    if (!search.dateFrom) errors.from = 'Enter a valid date';
  }
  if (values.to) {
    search.dateTo = endOfLocalDay(values.to) ?? undefined;
    if (!search.dateTo) errors.to = 'Enter a valid date';
  }
  if (search.dateFrom && search.dateTo && search.dateFrom > search.dateTo) {
    errors.to = 'The end date is before the start date';
  }

  const minPaise = parsePrice(values.minPrice, 'minPrice', errors);
  const maxPaise = parsePrice(values.maxPrice, 'maxPrice', errors);
  if (minPaise !== undefined) search.minPrice = String(minPaise);
  if (maxPaise !== undefined) search.maxPrice = String(maxPaise);
  if (minPaise !== undefined && maxPaise !== undefined && minPaise > maxPaise) {
    errors.maxPrice = 'The maximum is lower than the minimum';
  }

  return { search, errors };
}

function parsePrice(
  value: string,
  field: 'minPrice' | 'maxPrice',
  errors: FilterErrors,
): number | undefined {
  if (!value.trim()) return undefined;
  const paise = rupeesToPaise(value);
  if (paise === null) {
    errors[field] = 'Enter an amount in rupees, like 499 or 499.50';
    return undefined;
  }
  return paise;
}

/** Filters live in the URL so a search can be shared or bookmarked. */
export function filtersFromParams(params: URLSearchParams): FilterValues {
  const values = { ...EMPTY_FILTERS };
  for (const key of Object.keys(values) as Array<keyof FilterValues>) {
    values[key] = params.get(key) ?? '';
  }
  return values;
}

export function filtersToParams(values: FilterValues): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value.trim()) params.set(key, value.trim());
  }
  return params;
}

export function hasActiveFilters(values: FilterValues): boolean {
  return Object.values(values).some((value) => value.trim() !== '');
}
