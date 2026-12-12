import type { EventInput } from '../../api/endpoints';
import { EVENT_CATEGORIES, type EventCategory, type TicketEvent } from '../../api/types';
import { isoToLocalInput, localInputToIso } from '../../lib/dates';
import { paiseToRupeesInput, rupeesToPaise } from '../../lib/money';

/** The admin event form, as typed: rupees for price, local time for the start. */
export interface EventFormValues {
  code: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string; // datetime-local value, in the admin's own timezone
  price: string; // rupees
  seats: string; // only used when creating
}

export type EventFormErrors = Partial<Record<keyof EventFormValues, string>>;

export const EMPTY_EVENT_FORM: EventFormValues = {
  code: '',
  name: '',
  venue: '',
  category: 'CONCERT',
  startsAt: '',
  price: '',
  seats: '',
};

export function formFromEvent(event: TicketEvent): EventFormValues {
  return {
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: isoToLocalInput(event.startsAt),
    price: paiseToRupeesInput(event.ticketPricePaise),
    seats: String(event.seatsAvailable),
  };
}

/**
 * Checks what the browser can check and converts to API units. The server still validates
 * everything (unique code, start in the future); its field errors are mapped back with
 * apiFieldToFormField.
 */
export function toEventInput(
  values: EventFormValues,
  mode: 'create' | 'edit',
): { input: EventInput; errors: EventFormErrors } {
  const errors: EventFormErrors = {};
  const required = (field: keyof EventFormValues, label: string) => {
    if (!values[field].trim()) errors[field] = `${label} is required`;
  };

  required('code', 'Code');
  required('name', 'Name');
  required('venue', 'Venue');

  if (!(EVENT_CATEGORIES as readonly string[]).includes(values.category)) {
    errors.category = 'Choose a category';
  }

  const startsAt = localInputToIso(values.startsAt);
  if (!startsAt) errors.startsAt = 'Choose a date and time';

  const pricePaise = rupeesToPaise(values.price);
  if (pricePaise === null) errors.price = 'Enter a price in rupees, like 499 or 0 for free';

  let seatsAvailable: number | undefined;
  if (mode === 'create') {
    seatsAvailable = Number(values.seats);
    if (!/^\d+$/.test(values.seats.trim()) || seatsAvailable < 1) {
      errors.seats = 'Enter a whole number of seats, at least 1';
    }
  }

  return {
    input: {
      code: values.code.trim(),
      name: values.name.trim(),
      venue: values.venue.trim(),
      category: values.category as EventCategory,
      startsAt: startsAt ?? '',
      ticketPricePaise: pricePaise ?? 0,
      ...(seatsAvailable !== undefined && { seatsAvailable }),
    },
    errors,
  };
}

/** Only the fields that differ from the saved event, so an edit never rewrites the rest. */
export function changedFields(original: TicketEvent, input: EventInput): Partial<EventInput> {
  const changes: Partial<EventInput> = {};
  if (input.code.toUpperCase() !== original.code) changes.code = input.code;
  if (input.name !== original.name) changes.name = input.name;
  if (input.venue !== original.venue) changes.venue = input.venue;
  if (input.category !== original.category) changes.category = input.category;
  if (new Date(input.startsAt).getTime() !== new Date(original.startsAt).getTime()) {
    changes.startsAt = input.startsAt;
  }
  if (input.ticketPricePaise !== original.ticketPricePaise) changes.ticketPricePaise = input.ticketPricePaise;
  return changes;
}

/** The API names fields in its own units; the form names them in the admin's. */
export function apiFieldToFormField(field: string): keyof EventFormValues | undefined {
  const map: Record<string, keyof EventFormValues> = {
    code: 'code',
    name: 'name',
    venue: 'venue',
    category: 'category',
    startsAt: 'startsAt',
    ticketPricePaise: 'price',
    seatsAvailable: 'seats',
  };
  return map[field];
}
