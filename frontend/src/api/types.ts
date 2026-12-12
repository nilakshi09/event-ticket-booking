/** Shapes returned by the TicketWise API. */

export type Role = 'USER' | 'ADMIN';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export const EVENT_CATEGORIES = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE', 'OTHER'] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export interface TicketEvent {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  ticketPricePaise: number;
  seatsAvailable: number;
}

export interface Booking {
  id: string;
  eventId: string;
  tickets: number;
  unitPricePaise: number;
  totalPricePaise: number;
  status: 'CONFIRMED' | 'CANCELLED';
  bookedAt: string;
  cancelledAt: string | null;
  canCancel: boolean;
  event: Pick<TicketEvent, 'id' | 'code' | 'name' | 'venue' | 'startsAt'>;
}

export interface FieldError {
  field: string;
  message: string;
}
