import { describe, expect, it } from 'vitest';
import type { TicketEvent } from '../../api/types';
import { apiFieldToFormField, changedFields, EMPTY_EVENT_FORM, formFromEvent, toEventInput } from './eventForm';

// Tests run with TZ=Asia/Kolkata (UTC+05:30), set in vite.config.ts

const savedEvent: TicketEvent = {
  id: 'event-1',
  code: 'INDIE-01',
  name: 'Indie Night',
  venue: 'Indore',
  category: 'CONCERT',
  startsAt: '2027-03-20T14:00:00.000Z',
  ticketPricePaise: 49900,
  seatsAvailable: 80,
};

const validForm = {
  ...EMPTY_EVENT_FORM,
  code: ' indie-01 ',
  name: ' Indie Night ',
  venue: 'Indore',
  category: 'CONCERT',
  startsAt: '2027-03-20T19:30',
  price: '499',
  seats: '80',
};

describe('toEventInput', () => {
  it('converts the form to API units: trimmed text, UTC start, paise, seats', () => {
    const { input, errors } = toEventInput(validForm, 'create');

    expect(errors).toEqual({});
    expect(input).toEqual({
      code: 'indie-01',
      name: 'Indie Night',
      venue: 'Indore',
      category: 'CONCERT',
      startsAt: '2027-03-20T14:00:00.000Z',
      ticketPricePaise: 49900,
      seatsAvailable: 80,
    });
  });

  it('leaves seats out when editing, because seats only change with add-seats', () => {
    const { input } = toEventInput(validForm, 'edit');

    expect(input).not.toHaveProperty('seatsAvailable');
  });

  it('accepts a free event', () => {
    expect(toEventInput({ ...validForm, price: '0' }, 'create').input.ticketPricePaise).toBe(0);
  });

  it('reports every problem the browser can spot', () => {
    const { errors } = toEventInput(
      { ...EMPTY_EVENT_FORM, category: 'PARTY', price: 'cheap', seats: '0' },
      'create',
    );

    expect(errors).toEqual({
      code: 'Code is required',
      name: 'Name is required',
      venue: 'Venue is required',
      category: 'Choose a category',
      startsAt: 'Choose a date and time',
      price: 'Enter a price in rupees, like 499 or 0 for free',
      seats: 'Enter a whole number of seats, at least 1',
    });
  });
});

describe('formFromEvent', () => {
  it('shows a saved event in the admin units: local time and rupees', () => {
    expect(formFromEvent(savedEvent)).toMatchObject({
      startsAt: '2027-03-20T19:30',
      price: '499.00',
      seats: '80',
    });
  });
});

describe('changedFields', () => {
  it('is empty when nothing changed, even if the code differs only in letter case', () => {
    const { input } = toEventInput(formFromEvent({ ...savedEvent }), 'edit');

    expect(changedFields(savedEvent, { ...input, code: 'indie-01' })).toEqual({});
  });

  it('contains only what changed', () => {
    const { input } = toEventInput({ ...formFromEvent(savedEvent), name: 'Indie Night II', price: '599' }, 'edit');

    expect(changedFields(savedEvent, input)).toEqual({ name: 'Indie Night II', ticketPricePaise: 59900 });
  });
});

describe('apiFieldToFormField', () => {
  it('maps API field names to form fields', () => {
    expect(apiFieldToFormField('ticketPricePaise')).toBe('price');
    expect(apiFieldToFormField('seatsAvailable')).toBe('seats');
    expect(apiFieldToFormField('startsAt')).toBe('startsAt');
    expect(apiFieldToFormField('unknown')).toBeUndefined();
  });
});
