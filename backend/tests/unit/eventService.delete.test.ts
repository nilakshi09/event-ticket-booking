import { randomUUID } from 'node:crypto';
import { Prisma, type PrismaClient } from '../../src/generated/prisma/client';
import { EventService } from '../../src/modules/events/events.service';

/**
 * The race "a booking is made between the confirmed-bookings check and the delete" can't be
 * staged reliably over HTTP, so this unit test fakes the database to hit that exact moment:
 * the check finds no confirmed bookings, then the delete is refused by the foreign key.
 */
describe('EventService.delete when a booking slips in before the delete', () => {
  function fakePrisma(): PrismaClient {
    const restrictViolation = new Prisma.PrismaClientKnownRequestError(
      'Foreign key constraint violated',
      { code: 'P2003', clientVersion: Prisma.prismaVersion.client },
    );
    const tx = {
      booking: {
        count: jest.fn().mockResolvedValue(0), // the check sees no confirmed bookings
        deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
      },
      event: { delete: jest.fn().mockRejectedValue(restrictViolation) },
    };
    return {
      event: { findUnique: jest.fn().mockResolvedValue({ id: 'event' }) },
      $transaction: jest.fn((work: (client: typeof tx) => Promise<unknown>) => work(tx)),
    } as unknown as PrismaClient;
  }

  it('reports 409 EVENT_HAS_BOOKINGS instead of crashing', async () => {
    const service = new EventService(fakePrisma());

    await expect(service.delete(randomUUID())).rejects.toMatchObject({
      statusCode: 409,
      code: 'EVENT_HAS_BOOKINGS',
    });
  });
});
