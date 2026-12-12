import type { Request, Response } from 'express';
import '../../types/auth';
import { toBookingResponse } from './bookings.mapper';
import type { BookingService } from './bookings.service';

/** Translates HTTP requests into BookingService calls and shapes the responses. */
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
    const booking = await this.bookingService.book({
      // requireAuth guarantees req.user on this route
      userId: req.user!.id,
      eventId: req.params.id,
      tickets: req.body.tickets,
    });
    res.status(201).json(toBookingResponse(booking));
  };
}
