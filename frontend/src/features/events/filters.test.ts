import { describe, expect, it } from 'vitest';
import { EMPTY_FILTERS, filtersFromParams, filtersToParams, toEventSearch } from './filters';

// Tests run with TZ=Asia/Kolkata (UTC+05:30), set in vite.config.ts

describe('toEventSearch', () => {
  it('sends nothing for empty filters', () => {
    const { search, errors } = toEventSearch(EMPTY_FILTERS);

    expect(errors).toEqual({});
    expect(Object.values(search).filter((value) => value !== undefined)).toEqual([]);
  });

  it('turns local days into the whole day in the user timezone, as UTC', () => {
    const { search } = toEventSearch({ ...EMPTY_FILTERS, from: '2027-03-20', to: '2027-03-21' });

    expect(search.dateFrom).toBe('2027-03-19T18:30:00.000Z');
    expect(search.dateTo).toBe('2027-03-21T18:29:59.999Z');
  });

  it('turns rupee prices into paise', () => {
    const { search } = toEventSearch({ ...EMPTY_FILTERS, minPrice: '199', maxPrice: '499.50' });

    expect(search).toMatchObject({ minPrice: '19900', maxPrice: '49950' });
  });

  it('trims text filters and passes the category through', () => {
    const { search } = toEventSearch({ ...EMPTY_FILTERS, name: '  indie ', category: 'CONCERT' });

    expect(search).toMatchObject({ name: 'indie', category: 'CONCERT' });
  });

  it('reports fixable problems per field instead of searching', () => {
    const { errors } = toEventSearch({
      ...EMPTY_FILTERS,
      from: '2027-04-01',
      to: '2027-03-01',
      minPrice: 'cheap',
      category: 'PARTY',
    });

    expect(errors).toEqual({
      to: 'The end date is before the start date',
      minPrice: 'Enter an amount in rupees, like 499 or 499.50',
      category: 'Choose a category from the list',
    });
  });

  it('flags a maximum price below the minimum', () => {
    const { errors } = toEventSearch({ ...EMPTY_FILTERS, minPrice: '500', maxPrice: '100' });

    expect(errors.maxPrice).toBe('The maximum is lower than the minimum');
  });
});

describe('filters in the URL', () => {
  it('round-trips through URL parameters, leaving out empty ones', () => {
    const values = { ...EMPTY_FILTERS, name: 'indie', maxPrice: '500' };

    const params = filtersToParams(values);

    expect(params.toString()).toBe('name=indie&maxPrice=500');
    expect(filtersFromParams(params)).toEqual(values);
  });
});
