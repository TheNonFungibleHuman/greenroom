import type { Channel, Post } from './buffer'
import type { PostEventKind, PostEventRole } from './audit'
import { addDays, mondayIn, zonedInstant } from './tz'

export type Pillar = 'Educational' | 'Product' | 'Personal' | 'Opinion'

export const PILLARS: Pillar[] = ['Educational', 'Product', 'Personal', 'Opinion']

/** A brand is not a person: client accounts have no Personal pillar. */
export const CLIENT_PILLARS: Pillar[] = ['Educational', 'Product', 'Opinion']

export function pillarsFor(accountType: 'personal' | 'client'): Pillar[] {
  return accountType === 'client' ? CLIENT_PILLARS : PILLARS
}

export type SeedPost = Post & { pillar: Pillar }

/**
 * What the account is, not just how it sounds.
 *
 * Voice alone produces posts that are well-written and about nothing. The brief is
 * the thing that makes a finance account write about pensions and a travel agency
 * write about ferries — it goes into the prompt ahead of the voice, because subject
 * decides which sentence is worth writing.
 */
export type AccountBrief = {
  /** The account in a noun phrase: "a personal finance creator". */
  kind: string
  /** Who it is talking to, specifically enough to argue with. */
  audience: string
  /** What it is actually about, in the order it comes up. */
  subjects: string[]
  /** What it never does — the negative space that makes the rest recognisable. */
  avoids: string[]
  /** One sentence the owner would recognise as true. */
  summary: string
  /** What this account is actually for, in the owner's words. */
  goal: string
  source: 'ai' | 'seeded'
}

export type BrandSeed = {
  orgName: string
  /** The person who runs this account — the freelancer, not the brand. */
  ownerName: string
  brief: AccountBrief
  channels: Channel[]
  posts: Array<[string, Pillar]>
}

/* ------------------------------------------------------------------ personal */

const PERSONAL_BRIEF: AccountBrief = {
  kind: 'a personal finance creator',
  audience:
    'people in their twenties and thirties on a normal salary, trying to get ahead without turning money into a hobby',
  subjects: ['saving on an ordinary income', 'pensions and index funds', 'freelance and irregular income', 'the psychology of money'],
  avoids: ['get-rich-quick', 'individual stock picks', 'crypto', 'lifestyle envy'],
  summary: 'Money advice for people who have a salary, not a portfolio.',
  goal: 'to be the friend people forward to when someone finally asks how to start.',
  source: 'seeded',
}

const PERSONAL_CHANNELS: Channel[] = [
  {
    id: 'seed-ch-linkedin',
    name: 'Maya Chen',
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
      { day: 'sat', paused: false, times: ['10:00'] },
      { day: 'sun', paused: false, times: ['16:00'] },
    ],
  },
  {
    id: 'seed-ch-x',
    name: 'mayachenmoney',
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
      // Weekends are open on this one channel. Every other channel pauses them,
      // which is realistic, but it left the demo with nothing to plan at all on a
      // Saturday — the rest of the week has passed and the weekend was closed.
      { day: 'sat', paused: false, times: ['11:00'] },
      { day: 'sun', paused: false, times: ['11:00'] },
    ],
  },
  {
    id: 'seed-ch-instagram',
    name: 'mayachen',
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
      { day: 'sat', paused: false, times: ['10:00'] },
      { day: 'sun', paused: false, times: ['16:00'] },
    ],
  },
  {
    id: 'seed-ch-threads',
    name: 'mayachen',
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
      { day: 'sat', paused: false, times: ['10:00'] },
      { day: 'sun', paused: false, times: ['16:00'] },
    ],
  },
]

const PERSONAL_POSTS: Array<[string, Pillar]> = [
  ['The 50/30/20 rule is fine until your rent is half your income. Then it is a guilt schedule.', 'Opinion'],
  ['I moved £400 into my pension this morning. It took ninety seconds and I will not think about it again until March.', 'Personal'],
  ['Three things nobody tells you about freelancing: the tax bill is quarterly, the gaps are unpaid, and the good months are for saving.', 'Educational'],
  ['Compound interest is boring for four years and then it is the only thing you talk about.', 'Educational'],
  ['Your emergency fund is not an investment. It is a permission slip to stop panicking.', 'Opinion'],
  ['I built the spreadsheet. It has eleven tabs. I use two of them.', 'Personal'],
  ['A 1% fee on a pension sounds small. Over thirty years it is a car.', 'Educational'],
  ['Most budgeting advice assumes a stable income. Most people do not have one.', 'Opinion'],
  ['The first £1,000 is the hard one. After that the habit does the work.', 'Educational'],
  ['I stopped tracking every coffee. I started tracking the three big bills. My savings went up.', 'Personal'],
  ['Index funds are not exciting. That is the feature.', 'Educational'],
  ['Nobody feels rich at their first £10k. You feel like you are finally allowed to breathe.', 'Personal'],
  ['If your bank app needs a tutorial, your money is not the problem, the app is.', 'Opinion'],
  ['The best financial decision I made was automating it so I never had to decide again.', 'Personal'],
  ['Rent, pension, food, everything else. In that order. That is the whole system.', 'Educational'],
  ['Tax returns are not hard. They are just boring in a way that costs money if you skip them.', 'Opinion'],
  ['I keep a list of things I wanted to buy and did not. It is longer than I expected.', 'Personal'],
  ['A raise you do not redirect is a raise you will never see.', 'Educational'],
  ['Debt is not a moral failing. It is a number with an interest rate attached.', 'Opinion'],
  ['The spreadsheet that finally worked had four rows and no formatting.', 'Personal'],
  ['Saving 10% on £25k is a different life from saving 10% on £80k. Same advice, different weight.', 'Opinion'],
  ['I read my pension statement for the first time in two years. It was fine. The dread was the expensive part.', 'Personal'],
  ['Emergency fund first, then the boring index fund, then the fun stuff. In that order, every time.', 'Educational'],
  ['You do not need a better app. You need one transfer you do not cancel.', 'Opinion'],
]

/* -------------------------------------------------------------------- client */

const CLIENT_BRIEF: AccountBrief = {
  kind: 'a small travel agency',
  audience:
    'families and couples who want a trip that feels considered rather than booked, and who have been burned by a schedule that was too full',
  subjects: ['destinations worth the journey', 'trip planning and pacing', 'shoulder and off-season travel', 'slowing down on purpose'],
  avoids: ['discount hype', 'bucket-list pressure', 'generic inspiration quotes', 'luxury posturing'],
  summary: 'Trips with room to breathe, planned by people who have been there.',
  goal: 'to be the first name a family thinks of when they decide to take the long trip.',
  source: 'seeded',
}

const CLIENT_CHANNELS: Channel[] = [
  {
    id: 'seed-ch-linkedin',
    name: 'Meridian Travel',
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
      { day: 'sat', paused: false, times: ['10:00'] },
      { day: 'sun', paused: false, times: ['16:00'] },
    ],
  },
  {
    id: 'seed-ch-x',
    name: 'meridiantravel',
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
      // Weekends are open on this one channel. Every other channel pauses them,
      // which is realistic, but it left the demo with nothing to plan at all on a
      // Saturday — the rest of the week has passed and the weekend was closed.
      { day: 'sat', paused: false, times: ['11:00'] },
      { day: 'sun', paused: false, times: ['11:00'] },
    ],
  },
  {
    id: 'seed-ch-instagram',
    name: 'meridiantravel',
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
      { day: 'sat', paused: false, times: ['10:00'] },
      { day: 'sun', paused: false, times: ['16:00'] },
    ],
  },
  {
    id: 'seed-ch-threads',
    name: 'meridiantravel',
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
      { day: 'sat', paused: false, times: ['10:00'] },
      { day: 'sun', paused: false, times: ['16:00'] },
    ],
  },
]

const CLIENT_POSTS: Array<[string, Pillar]> = [
  ['Three things we check before recommending a hotel: the walk to breakfast, the noise at night, and whether the photos are recent.', 'Educational'],
  ['The cheapest flight is rarely the cheapest trip. The 6am departure costs you a taxi and a whole day.', 'Educational'],
  ['If a destination needs three flights, it needs a longer stay to be worth it.', 'Educational'],
  ['Three places in one week is a coach tour. Two is a trip.', 'Educational'],
  ['Hand luggage only is a skill. It takes one trip to learn and then you never go back.', 'Educational'],
  ['Three days in one city beats one day in three.', 'Educational'],
  ['We booked a family of five into a house with one bathroom. We have learned things.', 'Educational'],
  ['The suitcase you take is the holiday you have. Pack for the weather you will actually get.', 'Educational'],
  ['New this season: three nights in Porto and two in the Douro, one train between them, no internal flights.', 'Product'],
  ['We added a slow week for October. Six nights, two towns, nothing booked after Wednesday.', 'Product'],
  ['Every itinerary now comes with the walk from the station to the hotel written out. It is the part people ask about.', 'Product'],
  ['We cut the airport transfer from the Seville week. The tram takes eleven minutes and costs two euros.', 'Product'],
  ['Everyone goes to Lisbon in July. Go in October and the same city has room for you.', 'Opinion'],
  ['A trip with four stops is a schedule. A trip with two is a holiday.', 'Opinion'],
  ['Off-season is not a compromise. It is the same place without the queue.', 'Opinion'],
  ['Travel insurance is the only part of a holiday you hope to waste.', 'Opinion'],
  ['A good itinerary has white space in it. Otherwise it is a work schedule with better photos.', 'Opinion'],
  ['The best day to book is not a Tuesday. It is when your dates are fixed and the price is fair.', 'Opinion'],
  ['A travel agent is not a booking engine. We are the person who tells you not to go in August.', 'Opinion'],
  ['Ferries are slower and better. You see the coast instead of the cloud.', 'Opinion'],
  ['Our clients ask for recommendations. What they want is permission to slow down.', 'Opinion'],
  ['Shoulder season is the best-kept thing in travel, and it is not a secret. People are just impatient.', 'Opinion'],
  ['A holiday you need a holiday after is not a holiday.', 'Opinion'],
  ['We would rather spend a day reaching somewhere than arrive at a place that looks like everywhere else.', 'Opinion'],
]

/* --------------------------------------------------------------------- api */

export function seedFor(accountType: 'personal' | 'client'): BrandSeed {
  return accountType === 'client'
    ? {
        orgName: 'Meridian Travel',
        ownerName: 'Dana Whitfield',
        brief: CLIENT_BRIEF,
        channels: CLIENT_CHANNELS,
        posts: CLIENT_POSTS,
      }
    : {
        orgName: 'Maya Chen',
        ownerName: 'Maya Chen',
        brief: PERSONAL_BRIEF,
        channels: PERSONAL_CHANNELS,
        posts: PERSONAL_POSTS,
      }
}

const CHANNEL_IDS = PERSONAL_CHANNELS.map((c) => c.id)

/**
 * The seeded brand spreads its history over the last ninety days so the voice and
 * pillar screens have something honest to read. Dates are relative to now, so the
 * demo never goes stale.
 */
export function seedPosts(accountType: 'personal' | 'client' = 'personal'): SeedPost[] {
  const { posts } = seedFor(accountType)
  const now = Date.now()
  const day = 86_400_000
  return posts.map(([text, pillar], i) => {
    const channelId = CHANNEL_IDS[i % CHANNEL_IDS.length]
    // Spread across the whole window and finish at today, so the calendar has
    // something in the current month rather than a cluster three months back.
    const daysAgo = Math.round(90 - (i * 90) / Math.max(1, posts.length - 1))
    const at = new Date(now - daysAgo * day)
    return {
      id: `seed-post-${i}`,
      text,
      status: 'sent',
      dueAt: at.toISOString(),
      channelId,
      createdAt: at.toISOString(),
      pillar,
    }
  })
}

export type SeedAuditEvent = {
  postId: string
  kind: PostEventKind
  actor: string
  actorRole: PostEventRole
  detail?: string
  at: string
}

/**
 * The history of the seeded account, so a fresh browser's History tab is not empty.
 *
 * Only posts that are already in the past get events, and every timestamp is derived
 * from the post's own due time — so nothing in the demo claims a scheduled post was
 * drafted tomorrow. Meridian Travel's account includes the client's side of the
 * conversation; Maya Chen's is self-reviewed, so it has no client events.
 */
export function seedAuditEvents(
  accountType: 'personal' | 'client' = 'personal',
): SeedAuditEvent[] {
  const posts = seedPosts(accountType)
  const now = Date.now()
  const day = 86_400_000
  const owner = seedFor(accountType).ownerName
  const client = accountType === 'client' ? 'Sofia Marchetti' : null

  // Posts at least three days old, so every event below can sit before now.
  const settled = posts
    .filter((p) => {
      const due = p.dueAt ? Date.parse(p.dueAt) : NaN
      return Number.isFinite(due) && due < now - 3 * day
    })
    .slice(-3)
  const out: SeedAuditEvent[] = []

  for (const [index, post] of settled.entries()) {
    const due = Date.parse(post.dueAt ?? '')
    const at = (offset: number) => new Date(due + offset).toISOString()

    out.push({
      postId: post.id,
      kind: 'drafted',
      actor: 'Greenroom AI',
      actorRole: 'ai',
      detail: 'Drafted from the account brief',
      at: at(-48 * 3_600_000),
    })
    out.push({
      postId: post.id,
      kind: 'sent',
      actor: owner,
      actorRole: 'owner',
      detail: 'Sent for review',
      at: at(-24 * 3_600_000),
    })

    // One settled post keeps the full conversation, so the History tab has more than
    // a mechanical drafted → published line to show.
    if (index === settled.length - 1 && client) {
      out.push({
        postId: post.id,
        kind: 'edited',
        actor: owner,
        actorRole: 'owner',
        detail: 'Tightened the opening line',
        at: at(-22 * 3_600_000),
      })
      out.push({
        postId: post.id,
        kind: 'commented',
        actor: client,
        actorRole: 'client',
        detail: 'Could we lead with the slower pace here?',
        at: at(-20 * 3_600_000),
      })
      out.push({
        postId: post.id,
        kind: 'approved',
        actor: client,
        actorRole: 'client',
        detail: 'Approved',
        at: at(-18 * 3_600_000),
      })
    }

    out.push({
      postId: post.id,
      kind: 'promoted',
      actor: owner,
      actorRole: 'owner',
      detail: 'Approved and scheduled in Buffer',
      at: at(-16 * 3_600_000),
    })
    out.push({
      postId: post.id,
      kind: 'published',
      actor: 'Buffer',
      actorRole: 'system',
      detail: 'Published',
      at: at(5 * 60_000),
    })
  }

  return out
}

export function seedChannels(accountType: 'personal' | 'client' = 'personal'): Channel[] {
  return seedFor(accountType).channels
}

export function channelById(id: string): Channel | undefined {
  return PERSONAL_CHANNELS.find((c) => c.id === id) ?? CLIENT_CHANNELS.find((c) => c.id === id)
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
/**
 * Every open slot for a channel in a given week, in the channel's own timezone.
 *
 * This used to build each slot with `setHours`, which sets the hour wherever the code
 * is running — on the server that is UTC, so a channel posting at 09:00 in New York
 * was handed 09:00 UTC. The display was later corrected to the channel's zone, which
 * hid the bug: the slot looked right and was stored four hours wrong. A paused day
 * contributes nothing.
 */
export function slotsForWeek(channel: Channel, offsetWeeks = 0): Date[] {
  const tz = channel.timezone || 'UTC'
  const monday = mondayIn(tz, offsetWeeks)
  const out: Date[] = []

  channel.postingSchedule.forEach((d) => {
    if (d.paused) return
    const idx = DAY_KEYS.indexOf(d.day as (typeof DAY_KEYS)[number])
    if (idx < 0) return
    const date = addDays(monday, idx)
    d.times.forEach((t) => {
      const [h, m] = t.split(':').map(Number)
      out.push(zonedInstant(tz, date.year, date.monthIndex, date.day, h ?? 9, m ?? 0))
    })
  })

  return out.sort((a, b) => a.getTime() - b.getTime())
}
