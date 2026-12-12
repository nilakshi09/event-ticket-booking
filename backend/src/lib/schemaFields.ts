import { z } from 'zod';

/** A whole number of at least 1, with one clear message for every way it can be wrong. */
export function positiveWholeNumber(label: string) {
  const message = `${label} must be a whole number, at least 1`;
  return z.number({ error: message }).int({ error: message }).min(1, { error: message });
}
