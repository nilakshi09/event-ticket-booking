import { describe, expect, it } from 'vitest';
import {
  endOfLocalDay,
  formatEventDate,
  formatShortDate,
  hasStarted,
  isoToLocalInput,
  localInputToIso,
  startOfLocalDay,
} from './dates';

// Tests run with TZ=Asia/Kolkata (UTC+05:30), set in vite.config.ts

describe('localInputToIso', () => {
  it('turns a datetime-local value (local time) into a UTC ISO string', () => {
    expect(localInputToIso('2027-03-20T19:30')).toBe('2027-03-20T14:00:00.000Z');
  });

  it('handles a local time that is still the previous day in UTC', () => {
    expect(localInputToIso('2027-03-21T01:00')).toBe('2027-03-20T19:30:00.000Z');
  });

  it('returns null for an empty or invalid value', () => {
    expect(localInputToIso('')).toBeNull();
    expect(localInputToIso('not-a-date')).toBeNull();
  });
});

describe('isoToLocalInput', () => {
  it('turns an ISO string into a datetime-local value in local time', () => {
    expect(isoToLocalInput('2027-03-20T14:00:00.000Z')).toBe('2027-03-20T19:30');
  });

  it('round-trips with localInputToIso', () => {
    const value = '2027-12-31T23:45';
    expect(isoToLocalInput(localInputToIso(value)!)).toBe(value);
  });
});

describe('local day boundaries for date filters', () => {
  it('starts the day at local midnight', () => {
    expect(startOfLocalDay('2027-03-20')).toBe('2027-03-19T18:30:00.000Z');
  });

  it('ends the day at the last millisecond before the next local midnight', () => {
    expect(endOfLocalDay('2027-03-20')).toBe('2027-03-20T18:29:59.999Z');
  });

  it('returns null for an empty or invalid date', () => {
    expect(startOfLocalDay('')).toBeNull();
    expect(endOfLocalDay('2027-13-45')).toBeNull();
  });
});

describe('formatEventDate', () => {
  it('shows the date and time in the local timezone, in a readable form', () => {
    expect(formatEventDate('2027-03-20T14:00:00.000Z')).toBe('Sat, 20 Mar 2027, 7:30 pm');
  });
});

describe('hasStarted', () => {
  const now = new Date('2027-03-20T14:00:00.000Z');

  it('is false for a future start time', () => {
    expect(hasStarted('2027-03-20T14:00:01.000Z', now)).toBe(false);
  });

  it('is true at or after the start time', () => {
    expect(hasStarted('2027-03-20T14:00:00.000Z', now)).toBe(true);
    expect(hasStarted('2027-03-19T10:00:00.000Z', now)).toBe(true);
  });
});

describe('formatShortDate', () => {
  it('shows just the local date', () => {
    expect(formatShortDate('2027-03-20T20:00:00.000Z')).toBe('21 Mar 2027');
  });
});
