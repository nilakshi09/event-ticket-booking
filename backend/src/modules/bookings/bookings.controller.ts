import type { Request, Response } from 'express';
import { currentUser } from '../../middleware/requireAuth';
import { getValidatedBody } from '../../middleware/validate';
import { toBookingResponse } from './bookings.mapper';
import type { BookTicketsBody } from './bookings.schemas';
import type { BookingService } from './bookings.service';

/** Translates HTTP requests into BookingService calls and shapes the responses. */
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
    const { tickets } = getValidatedBody<BookTicketsBody>(req);
    const booking = await this.bookingService.book({
      userId: currentUser(req).id,
      eventId: req.params.id,
      tickets,
    });
    res.status(201).json(toBookingResponse(booking));
  };

  cancel = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
    const booking = await this.bookingService.cancel(req.params.id, currentUser(req).id);
    res.status(200).json(toBookingResponse(booking));
  };

  listMine = async (req: Request, res: Response): Promise<void> => {
    const bookings = await this.bookingService.listForUser(currentUser(req).id);
    // One "now" for the whole list, so canCancel is consistent across bookings
    const now = new Date();
    res.status(200).json(bookings.map((booking) => toBookingResponse(booking, now)));
  };
}
