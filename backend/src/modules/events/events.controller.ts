import type { Request, Response } from 'express';
import { toEventResponse } from './events.mapper';
import type { EventService } from './events.service';

/** Translates HTTP requests into EventService calls and shapes the responses. */
export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const { code, name, venue, category, startsAt, ticketPricePaise, seatsAvailable } = req.body;
    const event = await this.eventService.create({
      code,
      name,
      venue,
      category,
      startsAt: new Date(startsAt),
      ticketPricePaise,
      seatsAvailable,
    });
    res.status(201).json(toEventResponse(event));
  };
}
