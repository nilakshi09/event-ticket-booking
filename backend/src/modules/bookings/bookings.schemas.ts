import { z } from 'zod';
import { positiveWholeNumber } from '../../lib/schemaFields';

export const bookTicketsSchema = z.object({
  tickets: positiveWholeNumber('Tickets'),
});

export type BookTicketsBody = z.infer<typeof bookTicketsSchema>;
