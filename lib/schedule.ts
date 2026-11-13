'use client'

import type { Channel } from './buffer'

export type DayRule = { day: string; paused: boolean; times: string[] }

/** channelId → the seven day rules a person has edited. */
export type ScheduleOverride = Record<string, DayRule[]>

const KEY = 'gr-schedule'

export const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const
export const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function readSchedule(): ScheduleOverride {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as ScheduleOverride
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

export function saveSchedule(s: ScheduleOverride) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    /* the edit still applies for this visit */
  }
}

/**
 * A new account often has no posting schedule at all, and an existing one is rarely
 * right. An override replaces the channel's days outright, so the week is planned
 * against what the person actually intends rather than what Buffer last saw.
 */
export function applySchedule(channels: Channel[], overrides: ScheduleOverride): Channel[] {
  return channels.map((c) => {
    const rules = overrides[c.id]
    if (!rules || rules.length === 0) return c
    return { ...c, postingSchedule: rules as Channel['postingSchedule'] }
  })
}

/** A sensible starting week for a channel with nothing set: weekdays at nine. */
export function blankWeek(): DayRule[] {
  return DAYS.map((day) => ({
    day,
    paused: day === 'sat' || day === 'sun',
    times: day === 'sat' || day === 'sun' ? [] : ['09:00'],
  }))
}

/** How many posts a set of day rules would schedule in a week. */
export function slotsPerWeek(rules: DayRule[]): number {
  return rules.reduce((n, d) => (d.paused ? n : n + d.times.length), 0)
}

/** The offset, in ms, that `tz` is ahead of UTC at a given instant. */
function zoneOffsetMs(tz: string, at: Date): number {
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
 * The instant at which the clock in `tz` reads `hour:minute`, `daysAhead` days from now.
 *
 * The composer used to default to 09:00 in the browser's timezone, so a writer in
 * UTC+4 opened it at nine and the post landed at 05:00 in London. A default time has
 * to belong to the channel, not to whoever is holding the laptop.
 */
export function zonedSlot(tz: string, daysAhead: number, hour: number, minute = 0): Date {
  const today = new Date()
  const guess = Date.UTC(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() + daysAhead,
    hour,
    minute,
  )
  // Correct the UTC guess by the zone's offset at that approximate instant. One pass
  // is enough outside a DST boundary; the second pass settles the boundary itself.
  const first = new Date(guess - zoneOffsetMs(tz, new Date(guess)))
  return new Date(guess - zoneOffsetMs(tz, first))
}

/** The next scheduled slot for a channel, or 09:00 tomorrow in its zone. */
export function nextSlot(rules: DayRule[] | undefined, tz: string): Date {
  const active = (rules ?? []).filter((d) => !d.paused && d.times.length > 0)
  const firstTime = active
    .flatMap((d) => d.times)
    .sort()[0]

  const [h, m] = (firstTime ?? '09:00').split(':').map(Number)
  return zonedSlot(tz, 1, h, m)
}
