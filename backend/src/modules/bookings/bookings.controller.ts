import type { Request, Response } from 'express';
import '../../types/auth';
import { toBookingResponse } from './bookings.mapper';
import type { BookTicketsBody } from './bookings.schemas';
import type { BookingService } from './bookings.service';

/** Translates HTTP requests into BookingService calls and shapes the responses. */
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
    const { tickets } = req.body as BookTicketsBody; // validated by bookTicketsSchema
    const booking = await this.bookingService.book({
      // requireAuth guarantees req.user on this route
      userId: req.user!.id,
      eventId: req.params.id,
      tickets,
    });
    res.status(201).json(toBookingResponse(booking));
  };

  cancel = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
    const booking = await this.bookingService.cancel(req.params.id, req.user!.id);
    res.status(200).json(toBookingResponse(booking));
  };

  listMine = async (req: Request, res: Response): Promise<void> => {
    const bookings = await this.bookingService.listForUser(req.user!.id);
    // One "now" for the whole list, so canCancel is consistent across bookings
    const now = new Date();
    res.status(200).json(bookings.map((booking) => toBookingResponse(booking, now)));
  };
}
