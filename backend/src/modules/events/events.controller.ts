import type { Request, Response } from 'express';
import { Role } from '../../generated/prisma/client';
import { currentUser } from '../../middleware/requireAuth';
import { getValidatedBody, getValidatedQuery } from '../../middleware/validate';
import { toEventResponse } from './events.mapper';
import type {
  AddSeatsBody,
  CreateEventInput,
  SearchEventsQuery,
  UpdateEventInput,
} from './events.schemas';
import type { EventService } from './events.service';

/** Translates HTTP requests into EventService calls and shapes the responses. */
export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const event = await this.eventService.create(getValidatedBody<CreateEventInput>(req));
    res.status(201).json(toEventResponse(event));
  };

  /** Serves both GET /api/events and GET /api/events/search; the list simply has no filters. */
  search = async (req: Request, res: Response): Promise<void> => {
    const query = getValidatedQuery<SearchEventsQuery>(res);
    // Only admins may see past events; for everyone else the flag is ignored
    const includePast = query.includePast && currentUser(req).role === Role.ADMIN;

    const events = await this.eventService.search({ ...query, includePast });
    res.status(200).json(events.map(toEventResponse));
  };

  update = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
    const changes = getValidatedBody<UpdateEventInput>(req);
    const event = await this.eventService.update(req.params.id, changes);
    res.status(200).json(toEventResponse(event));
  };

  addSeats = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
    const { seats } = getValidatedBody<AddSeatsBody>(req);
    const event = await this.eventService.addSeats(req.params.id, seats);
    res.status(200).json(toEventResponse(event));
  };

  delete = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
    await this.eventService.delete(req.params.id);
    res.status(204).end();
  };

  getById = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
    const event = await this.eventService.getById(req.params.id);
    res.status(200).json(toEventResponse(event));
  };
}
