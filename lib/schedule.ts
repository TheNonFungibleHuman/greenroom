'use client'

import type { Channel } from './buffer'
import { addDays, todayIn, zonedInstant } from './tz'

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



/**
 * The instant at which the clock in `tz` reads `hour:minute`, `daysAhead` days from now.
 *
 * The composer used to default to 09:00 in the browser's timezone, so a writer in
 * UTC+4 opened it at nine and the post landed at 05:00 in London. A default time has
 * to belong to the channel, not to whoever is holding the laptop.
 */
export function zonedSlot(tz: string, daysAhead: number, hour: number, minute = 0): Date {
  // "Today" has to be today *in the channel's zone*, not wherever this code runs.
  const t = todayIn(tz)
  const date = addDays({ year: t.year, monthIndex: t.monthIndex, day: t.day }, daysAhead)
  return zonedInstant(tz, date.year, date.monthIndex, date.day, hour, minute)
}

/** The next scheduled slot for a channel, or 09:00 tomorrow in its zone. */
export function nextSlot(rules: DayRule[] | undefined, tz: string): Date {
  const byDay = new Map((rules ?? []).map((rule) => [rule.day, rule]))
  const today = todayIn(tz)

  // Start at tomorrow: today's configured slots have usually already passed. Walk a full
  // week so a paused Monday is skipped in favour of the next day that actually posts.
  for (let ahead = 1; ahead <= 7; ahead++) {
    const rule = byDay.get(DAYS[(today.weekday + ahead) % 7])
    const times = rule && !rule.paused ? rule.times.filter(Boolean).sort() : []
    if (times.length === 0) continue

    const [h, m] = times[0].split(':').map(Number)
    return zonedSlot(tz, ahead, h, m)
  }

  // Nothing is configured anywhere: one sensible slot, still in the channel's zone.
  return zonedSlot(tz, 1, 9, 0)
}
