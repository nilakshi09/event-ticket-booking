import { z } from 'zod';

const TICKETS_MESSAGE = 'Tickets must be a whole number, at least 1';

export const bookTicketsSchema = z.object({
  tickets: z
    .number({ error: TICKETS_MESSAGE })
    .int({ error: TICKETS_MESSAGE })
    .min(1, { error: TICKETS_MESSAGE }),
});

export type BookTicketsBody = z.infer<typeof bookTicketsSchema>;
