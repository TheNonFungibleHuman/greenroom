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
