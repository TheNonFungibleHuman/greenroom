/**
 * Wall-clock arithmetic in a named zone.
 *
 * Everything here exists because a `Date` has no timezone: `setHours(9)` sets nine
 * o'clock wherever the code happens to be running. On a server that is UTC, so a
 * channel posting at 09:00 in New York was being given 09:00 UTC — four or five hours
 * off, and wrong in a way nobody notices until a post lands at the wrong time.
 *
 * This module is the single place that knows a zone exists. Both the planner (server)
 * and the composer (browser) import it, so a slot computed in one is the same instant
 * as a slot computed in the other.
 *
 * No 'use client' here: the planner runs on the server and the composer runs in the
 * browser, and both need the same answer.
 */

/** The offset, in ms, that `tz` is ahead of UTC at a given instant. */
export function zoneOffsetMs(tz: string, at: Date): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(at)

  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0)
  const asUtc = Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    get('hour') % 24,
    get('minute'),
    get('second'),
  )
  return asUtc - at.getTime()
}

/**
 * The instant at which the clock in `tz` reads the given wall-clock time.
 *
 * Two passes: the first uses the offset at the naive UTC guess, the second uses the
 * offset at that corrected instant. Outside a DST boundary they agree; on the
 * boundary the second pass is the one that is right.
 */
export function zonedInstant(
  tz: string,
  year: number,
  monthIndex: number,
  day: number,
  hour: number,
  minute = 0,
): Date {
  const guess = Date.UTC(year, monthIndex, day, hour, minute)
  const first = new Date(guess - zoneOffsetMs(tz, new Date(guess)))
  return new Date(guess - zoneOffsetMs(tz, first))
}

/** The calendar date and weekday in `tz` at a given instant. */
export function partsIn(
  tz: string,
  at: Date,
): { year: number; monthIndex: number; day: number; weekday: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
  }).formatToParts(at)

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  const names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  return {
    year: Number(get('year')),
    monthIndex: Number(get('month')) - 1,
    day: Number(get('day')),
    weekday: Math.max(0, names.indexOf(get('weekday'))),
  }
}

/** Today in `tz`, and which day of the week it is with Monday as 0. */
export function todayIn(tz: string): {
  year: number
  monthIndex: number
  day: number
  weekday: number
} {
  return partsIn(tz, new Date())
}

/**
 * The Monday of the week `offsetWeeks` away, as a plain calendar date in `tz`.
 *
 * Returned as numbers rather than a Date, because the caller then adds days and
 * builds instants — and a Date would drag the server's timezone back into it.
 */
export function mondayIn(
  tz: string,
  offsetWeeks = 0,
): { year: number; monthIndex: number; day: number } {
  const { year, monthIndex, day, weekday } = todayIn(tz)
  // UTC arithmetic on a calendar date, which is what we actually mean here.
  const base = new Date(Date.UTC(year, monthIndex, day - weekday + offsetWeeks * 7))
  return {
    year: base.getUTCFullYear(),
    monthIndex: base.getUTCMonth(),
    day: base.getUTCDate(),
  }
}

/** `n` days after a calendar date, still as a calendar date. */
export function addDays(
  date: { year: number; monthIndex: number; day: number },
  n: number,
): { year: number; monthIndex: number; day: number } {
  const d = new Date(Date.UTC(date.year, date.monthIndex, date.day + n))
  return { year: d.getUTCFullYear(), monthIndex: d.getUTCMonth(), day: d.getUTCDate() }
}
