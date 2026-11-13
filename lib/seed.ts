import type { Channel, Post } from './buffer'

export type Pillar = 'Educational' | 'Product' | 'Personal' | 'Opinion'

export const PILLARS: Pillar[] = ['Educational', 'Product', 'Personal', 'Opinion']

export type SeedPost = Post & { pillar: Pillar }

const CHANNELS: Channel[] = [
  {
    id: 'seed-ch-linkedin',
    name: 'Studio North',
    service: 'linkedin',
    descriptor: 'LinkedIn Page',
    isQueuePaused: false,
    timezone: 'Europe/London',
    postingSchedule: [
      { day: 'mon', paused: true, times: [] },
      { day: 'tue', paused: false, times: ['09:00'] },
      { day: 'wed', paused: true, times: [] },
      { day: 'thu', paused: false, times: ['09:00'] },
      { day: 'fri', paused: true, times: [] },
      { day: 'sat', paused: true, times: [] },
      { day: 'sun', paused: true, times: [] },
    ],
  },
  {
    id: 'seed-ch-x',
    name: 'studionorth',
    service: 'twitter',
    descriptor: 'X Profile',
    isQueuePaused: false,
    timezone: 'Europe/London',
    postingSchedule: [
      { day: 'mon', paused: false, times: ['14:30'] },
      { day: 'tue', paused: false, times: ['14:30'] },
      { day: 'wed', paused: false, times: ['14:30'] },
      { day: 'thu', paused: false, times: ['14:30'] },
      { day: 'fri', paused: false, times: ['14:30'] },
      { day: 'sat', paused: true, times: [] },
      { day: 'sun', paused: true, times: [] },
    ],
  },
  {
    id: 'seed-ch-instagram',
    name: 'studionorth',
    service: 'instagram',
    descriptor: 'Instagram Business',
    isQueuePaused: false,
    timezone: 'Europe/London',
    postingSchedule: [
      { day: 'mon', paused: true, times: [] },
      { day: 'tue', paused: true, times: [] },
      { day: 'wed', paused: true, times: [] },
      { day: 'thu', paused: false, times: ['10:00'] },
      { day: 'fri', paused: true, times: [] },
      { day: 'sat', paused: true, times: [] },
      { day: 'sun', paused: true, times: [] },
    ],
  },
  {
    id: 'seed-ch-threads',
    name: 'studionorth',
    service: 'threads',
    descriptor: 'Threads Profile',
    isQueuePaused: false,
    timezone: 'Europe/London',
    postingSchedule: [
      { day: 'mon', paused: false, times: ['09:00'] },
      { day: 'tue', paused: true, times: [] },
      { day: 'wed', paused: false, times: ['09:00'] },
      { day: 'thu', paused: true, times: [] },
      { day: 'fri', paused: false, times: ['09:00'] },
      { day: 'sat', paused: true, times: [] },
      { day: 'sun', paused: true, times: [] },
    ],
  },
]

const RAW: Array<[string, Pillar]> = [
  ['We shipped the thing this week. It does one job, and it does it without asking you to learn anything first.', 'Product'],
  ['Three things we learned shipping to twelve networks at once: none of them were technical.', 'Educational'],
  ['The best social teams do not have more ideas. They have a shorter distance between an idea and the queue.', 'Opinion'],
  ['A client asked us why the work took a week and the review took three. We did not have a good answer.', 'Personal'],
  ['Every studio says they are process-driven. Most of them mean they have a template.', 'Opinion'],
  ['We killed a feature this week that nobody asked for and two people loved. That was the whole conversation.', 'Product'],
  ['If your brand voice only survives when one person writes, it is not a brand voice. It is a habit.', 'Educational'],
  ['The first version of our onboarding was eleven screens. The second was three. The second one worked.', 'Educational'],
  ['Design debt and tech debt are the same debt. One just has better slides.', 'Opinion'],
  ['We wrote the case study before we wrote the feature. It made the feature smaller and better.', 'Educational'],
  ['Short version: it saves you a step.', 'Product'],
  ['We removed a button today. Signups went up.', 'Product'],
  ['Nobody reads the third paragraph. Write two.', 'Educational'],
  ['Your brand is what survives the rewrite.', 'Opinion'],
  ['Shipped: a smaller thing than last time, which is why it landed.', 'Product'],
  ['The queue is not the work. The queue is the receipt.', 'Opinion'],
  ['One good sentence beats four tidy ones.', 'Educational'],
  ['We stopped A/B testing copy. We started reading it out loud instead.', 'Educational'],
  ['Everything is a draft until someone says yes.', 'Opinion'],
  ['The shortest post we wrote this month got the most replies. That is not a coincidence, it is a ceiling.', 'Educational'],
  ['Behind the scenes of the week we shipped: four empty slots, two nervous edits, one very patient client.', 'Personal'],
  ['The desk at 7am, before anyone asks for anything.', 'Personal'],
  ['Six versions of the same headline. We used the fourth.', 'Personal'],
  ['A studio is a room with good light and bad chairs.', 'Personal'],
  ['The best feedback we got this year was one sentence long.', 'Personal'],
  ['Print run arrived. Still the best feeling in the job.', 'Personal'],
  ['We redesigned the same page three times. The first one was right.', 'Personal'],
  ['Coffee, then the hard part.', 'Personal'],
  ['New work for a client who reads every word.', 'Personal'],
  ['A rebrand is not a new logo. It is a decision everyone can make without asking.', 'Opinion'],
  ['Unpopular: your posting schedule is a promise, not a strategy.', 'Opinion'],
  ['Approval is not bureaucracy. It is the moment someone owns it.', 'Opinion'],
  ['Most content calendars are fiction written on a Sunday.', 'Opinion'],
  ['If it takes four people to post a sentence, the sentence is not the problem.', 'Opinion'],
  ['Consistency beats brilliance, and both beat whatever last week was.', 'Educational'],
  ['The tool is never the reason it did not ship.', 'Product'],
  ['You can tell a studio values from what it refuses to post.', 'Opinion'],
  ['Nobody remembers the post. They remember whether you were there.', 'Educational'],
]

const CHANNEL_IDS = CHANNELS.map((c) => c.id)

/**
 * The seeded brand spreads its history over the last ninety days so the voice and
 * pillar screens have something honest to read. Dates are relative to now, so the
 * demo never goes stale.
 */
export function seedPosts(): SeedPost[] {
  const now = Date.now()
  const day = 86_400_000
  return RAW.map(([text, pillar], i) => {
    const channelId = CHANNEL_IDS[i % CHANNEL_IDS.length]
    return {
      id: `seed-post-${i}`,
      text,
      status: 'sent',
      dueAt: new Date(now - (90 - i * 2) * day).toISOString(),
      channelId,
      createdAt: new Date(now - (90 - i * 2) * day).toISOString(),
      pillar,
    }
  })
}

export function seedChannels(): Channel[] {
  return CHANNELS
}

export function channelById(id: string): Channel | undefined {
  return CHANNELS.find((c) => c.id === id)
}

/** The pillar split across the whole seeded history, as percentages. */
export function seedMix(posts: SeedPost[]) {
  const total = posts.length || 1
  return PILLARS.map((p) => {
    const count = posts.filter((x) => x.pillar === p).length
    return { pillar: p, count, pct: Math.round((count / total) * 100) }
  })
}

/** Start of the week (Monday, 00:00 local) for a given offset in weeks. */
export function weekStart(offsetWeeks = 0): Date {
  const d = new Date()
  const dow = (d.getDay() + 6) % 7 // Monday = 0
  d.setDate(d.getDate() - dow + offsetWeeks * 7)
  d.setHours(0, 0, 0, 0)
  return d
}

export const DAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const

/**
 * Every open slot for a channel in a given week, as Date objects in the channel's
 * own schedule. A paused day contributes nothing — that is the whole point of
 * reading the schedule rather than assuming one.
 */
export function slotsForWeek(channel: Channel, offsetWeeks = 0): Date[] {
  const start = weekStart(offsetWeeks)
  const out: Date[] = []
  channel.postingSchedule.forEach((d) => {
    if (d.paused) return
    const idx = DAY_KEYS.indexOf(d.day as (typeof DAY_KEYS)[number])
    if (idx < 0) return
    d.times.forEach((t) => {
      const [h, m] = t.split(':').map(Number)
      const at = new Date(start)
      at.setDate(at.getDate() + idx)
      at.setHours(h ?? 9, m ?? 0, 0, 0)
      out.push(at)
    })
  })
  return out.sort((a, b) => a.getTime() - b.getTime())
}
