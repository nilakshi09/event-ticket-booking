import { z } from 'zod';
import { EventCategory } from '../../generated/prisma/client';

const CATEGORY_LIST = Object.values(EventCategory).join(', ');

/** Event codes are case-insensitive: stored trimmed and in uppercase. */
const codeField = z
  .string({ error: 'Code is required' })
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9-]{3,20}$/, {
    error: 'Code must be 3-20 characters using only letters, digits and hyphens',
  });

const requiredText = (label: string) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, { error: `${label} is required` });

/**
 * Must include a timezone (Z or an offset like +05:30) so the moment is unambiguous.
 * Converted to a Date, which the database stores in UTC.
 */
const futureDateTimeField = z
  .iso.datetime({
    offset: true,
    error: 'Start time must be an ISO date-time with a timezone, e.g. 2027-03-20T19:30:00+05:30',
  })
  .transform((value) => new Date(value))
  .refine((date) => date.getTime() > Date.now(), { error: 'Start time must be in the future' });

const wholeNumber = (label: string, min: number) =>
  z
    .number({ error: `${label} must be a number` })
    .int({ error: `${label} must be a whole number` })
    .min(min, { error: `${label} must be at least ${min}` });

export const createEventSchema = z.object({
  code: codeField,
  name: requiredText('Name'),
  venue: requiredText('Venue'),
  category: z.enum(EventCategory, { error: `Category must be one of: ${CATEGORY_LIST}` }),
  startsAt: futureDateTimeField,
  ticketPricePaise: wholeNumber('Ticket price (in paise)', 0),
  seatsAvailable: wholeNumber('Seats available', 1),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;

/**
 * Partial update with the same field rules as create. Seats are deliberately not
 * editable here: they only change through booking, cancelling and add-seats.
 */
export const updateEventSchema = createEventSchema
  .omit({ seatsAvailable: true })
  .partial()
  .extend({
    seatsAvailable: z.never({ error: 'Seats can only be changed with add-seats' }).optional(),
  })
  .refine((changes) => Object.keys(changes).length > 0, {
    error: 'Provide at least one field to update',
  });

export type UpdateEventInput = z.infer<typeof updateEventSchema>;

/** Query strings are text, so booleans arrive as "true"/"false"; anything else is a client bug. */
const booleanQueryField = (label: string) =>
  z
    .enum(['true', 'false'], { error: `${label} must be true or false` })
    .optional()
    .transform((value) => value === 'true');

export const listEventsQuerySchema = z.object({
  includePast: booleanQueryField('includePast'),
});

export type ListEventsQuery = z.infer<typeof listEventsQuerySchema>;

/** Free-text filter: trimmed, and an empty value counts as "no filter". */
const optionalTextFilter = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || undefined);

const optionalDateTimeFilter = (label: string) =>
  z.iso
    .datetime({
      offset: true,
      error: `${label} must be an ISO date-time with a timezone, e.g. 2027-03-20T00:00:00+05:30`,
    })
    .transform((value) => new Date(value))
    .optional();

const optionalPaiseFilter = (label: string) =>
  z
    .string()
    .regex(/^\d+$/, { error: `${label} must be a whole number of paise, 0 or more` })
    .transform(Number)
    .optional();

export const searchEventsQuerySchema = listEventsQuerySchema.extend({
  name: optionalTextFilter,
  venue: optionalTextFilter,
  category: z
    .string()
    .trim()
    .toUpperCase()
    .pipe(z.enum(EventCategory, { error: `Category must be one of: ${CATEGORY_LIST}` }))
    .optional(),
  dateFrom: optionalDateTimeFilter('dateFrom'),
  dateTo: optionalDateTimeFilter('dateTo'),
  minPrice: optionalPaiseFilter('minPrice'),
  maxPrice: optionalPaiseFilter('maxPrice'),
})
  // Equal ends are fine (one exact price or moment); only an inverted range is an error
  .refine(
    ({ minPrice, maxPrice }) =>
      minPrice === undefined || maxPrice === undefined || minPrice <= maxPrice,
    { error: 'minPrice cannot be greater than maxPrice', path: ['minPrice'] },
  )
  .refine(({ dateFrom, dateTo }) => !dateFrom || !dateTo || dateFrom <= dateTo, {
    error: 'dateFrom cannot be after dateTo',
    path: ['dateFrom'],
  });

export type SearchEventsQuery = z.infer<typeof searchEventsQuerySchema>;

const SEATS_MESSAGE = 'Seats must be a whole number, at least 1';

export const addSeatsSchema = z.object({
  seats: z
    .number({ error: SEATS_MESSAGE })
    .int({ error: SEATS_MESSAGE })
    .min(1, { error: SEATS_MESSAGE }),
});

export type AddSeatsBody = z.infer<typeof addSeatsSchema>;
