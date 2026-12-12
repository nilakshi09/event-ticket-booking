import { apiRequest } from './client';
import type { AuthResponse, Booking, EventCategory, TicketEvent } from './types';

export const authApi = {
  register: (input: { name: string; email: string; password: string }) =>
    apiRequest<AuthResponse>('/auth/register', { method: 'POST', body: input }),
  login: (input: { email: string; password: string }) =>
    apiRequest<AuthResponse>('/auth/login', { method: 'POST', body: input }),
};

export interface EventSearch {
  name?: string;
  venue?: string;
  category?: EventCategory | '';
  dateFrom?: string;
  dateTo?: string;
  minPrice?: string;
  maxPrice?: string;
  includePast?: boolean;
}

export interface EventInput {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  ticketPricePaise: number;
  seatsAvailable?: number;
}

export const eventsApi = {
  search: ({ includePast, ...filters }: EventSearch = {}) =>
    apiRequest<TicketEvent[]>('/events/search', {
      query: { ...filters, includePast: includePast ? 'true' : undefined },
    }),
  get: (id: string) => apiRequest<TicketEvent>(`/events/${id}`),
  create: (input: EventInput) => apiRequest<TicketEvent>('/events', { method: 'POST', body: input }),
  update: (id: string, changes: Partial<Omit<EventInput, 'seatsAvailable'>>) =>
    apiRequest<TicketEvent>(`/events/${id}`, { method: 'PUT', body: changes }),
  remove: (id: string) => apiRequest<void>(`/events/${id}`, { method: 'DELETE' }),
  addSeats: (id: string, seats: number) =>
    apiRequest<TicketEvent>(`/events/${id}/add-seats`, { method: 'POST', body: { seats } }),
};

export const bookingsApi = {
  book: (eventId: string, tickets: number) =>
    apiRequest<Booking>(`/events/${eventId}/book`, { method: 'POST', body: { tickets } }),
  mine: () => apiRequest<Booking[]>('/bookings/me'),
  cancel: (bookingId: string) =>
    apiRequest<Booking>(`/bookings/${bookingId}/cancel`, { method: 'POST' }),
};
