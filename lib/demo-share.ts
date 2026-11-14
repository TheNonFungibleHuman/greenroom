import { seedFor } from './seed'
import type { SharePayload, SharedPost } from './review'

/**
 * The demo calendar, at a short address.
 *
 * A real share is written to a store and the link carries its id. The store is not
 * always available, and a long signed token in a demo is a bad look on camera, so the
 * demo has its own fixed id and its payload is built from the seed at request time.
 * Nothing to persist, nothing to expire, and the link is `/r/demo`.
 *
 * Notes and approvals live in memory for the life of the server process. That is
 * deliberately not durable: a demo conversation does not need to survive a restart, and
 * it keeps the demo working with no database at all.
 */
export const DEMO_SHARE_ID = 'demo'

type StoredNote = { id: string; postId: string; authorName: string; text: string; createdAt: string }

const notes: Record<string, StoredNote[]> = {}
const approved = new Set<string>()

let seq = 0

/** The six posts the demo client sees, placed inside the current week. */
function demoPosts(): SharedPost[] {
  const seed = seedFor('client')
  const byPillar: Record<string, string[]> = {}
  for (const [text, pillar] of seed.posts) {
    ;(byPillar[pillar] ??= []).push(text)
  }

  const order = ['Educational', 'Product', 'Opinion']
  const picks: Array<[string, string]> = []
  for (let i = 0; picks.length < 6 && i < 20; i++) {
    for (const p of order) {
      const list = byPillar[p]
      if (list && list[i]) picks.push([list[i], p])
      if (picks.length >= 6) break
    }
  }

  // Monday of this week, at midnight, so the dates always look current.
  const now = new Date()
  const dow = (now.getDay() + 6) % 7
  const monday = new Date(now)
  monday.setDate(monday.getDate() - dow)
  monday.setHours(0, 0, 0, 0)

  const channels = seed.channels
  return picks.map(([text, pillar], i) => {
    const channel = channels[i % channels.length]
    const times = channel.postingSchedule.flatMap((d) => (d.paused ? [] : d.times)).sort()
    const time = times[0] ?? '09:00'
    const [h, m] = time.split(':').map(Number)
    const at = new Date(monday)
    at.setDate(at.getDate() + i)
    at.setHours(h ?? 9, m ?? 0, 0, 0)

    return {
      id: `demo-post-${i + 1}`,
      channelId: channel.id,
      service: channel.service,
      channelName: channel.name,
      dueAt: at.toISOString(),
      text,
      pillar,
      limit: channel.service === 'twitter' ? 280 : 3000,
      chars: text.length,
    }
  })
}

export function demoSharePayload(): SharePayload {
  const seed = seedFor('client')
  return {
    v: 1,
    demo: true,
    orgName: seed.orgName,
    ownerName: seed.ownerName,
    weekOffset: 0,
    posts: demoPosts(),
    ts: Date.now(),
  }
}

export function demoThreads(): Record<string, StoredNote[]> {
  return JSON.parse(JSON.stringify(notes)) as Record<string, StoredNote[]>
}

export function demoApproved(): string[] {
  return [...approved]
}

export function addDemoNote(postId: string, authorName: string, text: string): StoredNote {
  const note: StoredNote = {
    id: `demo-note-${++seq}`,
    postId,
    authorName,
    text,
    createdAt: new Date().toISOString(),
  }
  ;(notes[postId] ??= []).push(note)
  return note
}

export function approveDemoPost(postId: string) {
  approved.add(postId)
}
