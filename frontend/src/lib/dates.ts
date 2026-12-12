/**
 * The API speaks ISO date-times in UTC; people think in their local time.
 * These helpers convert at the edges so nothing else has to think about timezones.
 */

const LOCAL_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const LOCAL_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** A datetime-local input value ("2027-03-20T19:30", local time) as a UTC ISO string. */
export function localInputToIso(value: string): string | null {
  if (!LOCAL_DATE_TIME.test(value)) return null;
  const date = new Date(value); // a date-time without an offset is read as local time
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** A UTC ISO string as a datetime-local input value in local time. */
export function isoToLocalInput(iso: string): string {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}

/** Local midnight at the start of a "YYYY-MM-DD" day, as a UTC ISO string. */
export function startOfLocalDay(day: string): string | null {
  const date = parseLocalDay(day);
  return date ? date.toISOString() : null;
}

/** The last millisecond of a "YYYY-MM-DD" local day, as a UTC ISO string. */
export function endOfLocalDay(day: string): string | null {
  const date = parseLocalDay(day);
  if (!date) return null;
  date.setDate(date.getDate() + 1);
  return new Date(date.getTime() - 1).toISOString();
}

function parseLocalDay(day: string): Date | null {
  const match = LOCAL_DATE.exec(day);
  if (!match) return null;

  const [year, month, dayOfMonth] = match.slice(1).map(Number);
  const date = new Date(year, month - 1, dayOfMonth);
  // Reject impossible dates like 2027-13-45, which Date would silently roll over
  const isRealDate =
    date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === dayOfMonth;
  return isRealDate ? date : null;
}

const eventDateFormatter = new Intl.DateTimeFormat('en-IN', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

/**
 * "Sat, 20 Mar 2027, 7:30 pm" in the viewer's local time.
 * Built from parts because runtimes punctuate en-IN dates differently.
 */
export function formatEventDate(iso: string): string {
  const parts = Object.fromEntries(
    eventDateFormatter.formatToParts(new Date(iso)).map(({ type, value }) => [type, value]),
  );
  const time = `${parts.hour}:${parts.minute} ${parts.dayPeriod.toLowerCase()}`;
  return `${parts.weekday}, ${parts.day} ${parts.month} ${parts.year}, ${time}`;
}

/** Whether an event starting at `iso` has started by `now`. */
export function hasStarted(iso: string, now: Date = new Date()): boolean {
  return new Date(iso).getTime() <= now.getTime();
}

const shortDateFormatter = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

/** "20 Mar 2027", for secondary dates like when a booking was made. */
export function formatShortDate(iso: string): string {
  const parts = Object.fromEntries(
    shortDateFormatter.formatToParts(new Date(iso)).map(({ type, value }) => [type, value]),
  );
  return `${parts.day} ${parts.month} ${parts.year}`;
}
