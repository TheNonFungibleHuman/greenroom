import { seedFor } from './seed'
import type { SharePayload, SharedPost } from './review'
import type { PostEvent, PostEventInput } from './audit'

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

/* --------------------------------------------------------------------- audit */

/**
 * The demo's per-post history.
 *
 * It is seeded once from the posts the demo actually shows — drafts before each
 * post's slot, a comment and an approval on the most recent one — so the History tab
 * has something true to read on first load. Times are relative to now and clamped to
 * the past: the demo must never claim a post was published in the future. Events
 * added during a session live in memory with the notes and approvals above.
 */
const audit: Record<string, PostEvent[]> = {}
let auditSeeded = false
let auditSeq = 0

function pastIso(ms: number): string {
  return new Date(Math.min(ms, Date.now() - 60_000)).toISOString()
}

function seedAudit() {
  if (auditSeeded) return
  auditSeeded = true

  const now = Date.now()
  const posts = demoPosts()
  const owner = seedFor('client').ownerName
  // The contact at the organisation the work is being reviewed for. The demo's
  // comments are left by whoever opens the link; this seeds the conversation.
  const client = 'Sofia Marchetti'

  const push = (
    postId: string,
    kind: PostEvent['kind'],
    actor: string,
    actorRole: PostEvent['actorRole'],
    at: string,
    detail: string,
  ) => {
    const list = (audit[postId] ??= [])
    list.push({ id: `demo-audit-${++auditSeq}`, postId, kind, actor, actorRole, detail, at })
    if (list.length > 25) list.length = 25
  }

  const past = posts.filter((p) => Date.parse(p.dueAt) < now)
  for (const post of past) {
    const due = Date.parse(post.dueAt)
    push(post.id, 'drafted', 'Greenroom AI', 'ai', pastIso(due - 48 * 3_600_000), 'Drafted from your brief')
    push(post.id, 'sent', owner, 'owner', pastIso(due - 24 * 3_600_000), 'Sent for review')
    push(post.id, 'promoted', owner, 'owner', pastIso(due - 16 * 3_600_000), 'Approved and scheduled in Buffer')
    push(post.id, 'published', 'Buffer', 'system', pastIso(due + 5 * 60_000), 'Published')
  }

  const latest = past[past.length - 1]
  if (latest) {
    const due = Date.parse(latest.dueAt)
    push(latest.id, 'commented', client, 'client', pastIso(due - 20 * 3_600_000), 'Could we lead with the slower pace here?')
    push(latest.id, 'approved', client, 'client', pastIso(due - 18 * 3_600_000), 'Approved')
  }

  // The one post still ahead was planned before the week started, so its draft and
  // send already happened — without pretending they happened after the slot.
  const next = posts.find((p) => Date.parse(p.dueAt) >= now)
  if (next) {
    push(next.id, 'drafted', 'Greenroom AI', 'ai', pastIso(now - 3 * 3_600_000), 'Drafted from your brief')
    push(next.id, 'sent', owner, 'owner', pastIso(now - 2 * 3_600_000), 'Sent for review')
  }
}

export function demoAudit(): Record<string, PostEvent[]> {
  seedAudit()
  const out: Record<string, PostEvent[]> = {}
  for (const [postId, list] of Object.entries(audit)) {
    out[postId] = [...list].sort((a, b) => {
      const at = Date.parse(b.at) - Date.parse(a.at)
      return Number.isFinite(at) && at !== 0 ? at : b.id.localeCompare(a.id)
    })
  }
  return JSON.parse(JSON.stringify(out)) as Record<string, PostEvent[]>
}

export function addDemoAuditEvent(input: PostEventInput): PostEvent {
  seedAudit()

  const at = typeof input.at === 'string' && Number.isFinite(Date.parse(input.at))
    ? new Date(input.at).toISOString()
    : new Date().toISOString()
  const detail = input.detail?.trim().slice(0, 500)

  const event: PostEvent = {
    id: input.id?.trim() || `demo-audit-${++auditSeq}`,
    postId: input.postId,
    kind: input.kind,
    actor: input.actor,
    actorRole: input.actorRole,
    ...(detail ? { detail } : {}),
    at,
  }

  const list = (audit[event.postId] ??= [])
  list.unshift(event)
  if (list.length > 25) list.length = 25
  return event
}
