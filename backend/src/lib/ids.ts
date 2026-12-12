import { z } from 'zod';

const uuidSchema = z.uuid();

/** All ids in this app are uuids; anything else can't refer to a real record. */
export function isUuid(value: string): boolean {
  return uuidSchema.safeParse(value).success;
}
