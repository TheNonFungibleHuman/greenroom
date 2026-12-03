import { randomBytes } from 'crypto'
import { loadJson, shareIdForOrg, storeJson } from './share-store'
import { DEMO_SHARE_ID, addDemoAuditEvent, demoAudit } from './demo-share'
import { seedAuditEvents } from './seed'

/**
 * What happened to one post, in order.
 *
 * A week remembers what the plan is, not how it got there: an edit, a send to
 * review, a client's note and an approval all used to leave no trace on the owner's
 * side, so the History tab had nothing real to show. These events are that trace.
 *
 * They are stored per organisation, keyed by the post id the week and the review
 * link already share, so one log serves both surfaces.
 */
export type PostEventKind =
  | 'drafted'
  | 'edited'
  | 'sent'
  | 'commented'
  | 'approved'
  | 'promoted'
  | 'pulled'
  | 'published'

export type PostEventRole = 'ai' | 'owner' | 'client' | 'system'

export type PostEvent = {
  id: string
  postId: string
  kind: PostEventKind
  actor: string
  actorRole: PostEventRole
  detail?: string
  /** ISO 8601. */
  at: string
}

/** The event as a caller supplies it: the log stamps the id and the time. */
export type PostEventInput = {
  postId: string
  kind: PostEventKind
  actor: string
  actorRole: PostEventRole
  detail?: string
  id?: string
  at?: string
}

export const POST_EVENT_KINDS: PostEventKind[] = [
  'drafted',
  'edited',
  'sent',
  'commented',
  'approved',
  'promoted',
  'pulled',
  'published',
]

export const POST_EVENT_ROLES: PostEventRole[] = ['ai', 'owner', 'client', 'system']

/**
 * A log is a reading aid, not an archive.
 *
 * Twenty-five events is more than enough to explain one post, and two hundred posts
 * is more than a year of a normal account. Without a cap a long-lived organisation
 * would grow one JSON object until reading it cost more than the page it explains.
 */
const PER_POST_CAP = 25
const PER_ORG_POSTS = 200
const DETAIL_CAP = 500

const orgKey = (orgId: string) => `audit/${encodeURIComponent(orgId)}.json`
const shareKey = (shareId: string) => `audit/share-${shareId}.json`

/** The newest event for a post, or the same instant tie-broken by id. */
function newestFirst(a: PostEvent, b: PostEvent): number {
  const at = Date.parse(b.at) - Date.parse(a.at)
  if (Number.isFinite(at) && at !== 0) return at
  return b.id.localeCompare(a.id)
}

function isoOrNull(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const at = Date.parse(value)
  return Number.isFinite(at) ? new Date(at).toISOString() : null
}

function isKind(value: unknown): value is PostEventKind {
  return typeof value === 'string' && (POST_EVENT_KINDS as string[]).includes(value)
}

function isRole(value: unknown): value is PostEventRole {
  return typeof value === 'string' && (POST_EVENT_ROLES as string[]).includes(value)
}

function cleanDetail(value: unknown): string | undefined {
  const text = typeof value === 'string' ? value.trim() : ''
  return text ? text.slice(0, DETAIL_CAP) : undefined
}

function makeEvent(input: PostEventInput): PostEvent {
  return {
    id: input.id?.trim() || randomBytes(9).toString('base64url'),
    postId: input.postId,
    kind: input.kind,
    actor: input.actor.trim(),
    actorRole: input.actorRole,
    ...(cleanDetail(input.detail) ? { detail: cleanDetail(input.detail) } : {}),
    at: isoOrNull(input.at) ?? new Date().toISOString(),
  }
}

/** Tolerate an older or hand-edited object rather than letting one bad row hide the rest. */
function parseEvent(raw: unknown, postId: string): PostEvent | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  if (!isKind(r.kind) || !isRole(r.actorRole)) return null
  const actor = typeof r.actor === 'string' ? r.actor.trim() : ''
  const at = isoOrNull(r.at)
  if (!actor || !at) return null
  return {
    id: typeof r.id === 'string' && r.id ? r.id : randomBytes(9).toString('base64url'),
    postId,
    kind: r.kind,
    actor,
    actorRole: r.actorRole,
    ...(cleanDetail(r.detail) ? { detail: cleanDetail(r.detail) } : {}),
    at,
  }
}

/**
 * Sort newest-first, drop duplicate ids, and apply both caps.
 *
 * Sorting here — not only on write — means a stored object that predates a change,
 * or was written by an older instance, still reads in a predictable order.
 */
function normalize(raw: unknown): Record<string, PostEvent[]> {
  const out: Record<string, PostEvent[]> = {}
  if (!raw || typeof raw !== 'object') return out

  for (const [postId, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!postId || !Array.isArray(value)) continue
    const seen = new Set<string>()
    const events = value
      .map((event) => parseEvent(event, postId))
      .filter((event): event is PostEvent => {
        if (!event || seen.has(event.id)) return false
        seen.add(event.id)
        return true
      })
      .sort(newestFirst)
      .slice(0, PER_POST_CAP)
    if (events.length > 0) out[postId] = events
  }

  const posts = Object.entries(out).sort(
    (a, b) => (Date.parse(b[1][0]?.at ?? '') || 0) - (Date.parse(a[1][0]?.at ?? '') || 0),
  )
  const capped: Record<string, PostEvent[]> = {}
  for (const [postId, events] of posts.slice(0, PER_ORG_POSTS)) capped[postId] = events
  return capped
}

/** Combine several logs into one, without showing the same event twice. */
function mergeAudits(...parts: Array<Record<string, PostEvent[]>>): Record<string, PostEvent[]> {
  const merged: Record<string, PostEvent[]> = {}
  for (const part of parts) {
    for (const [postId, events] of Object.entries(part)) {
      ;(merged[postId] ??= []).push(...events)
    }
  }
  return normalize(merged)
}

/** Only the posts this link carries; a share must not expose the rest of the account. */
function forPosts(
  audit: Record<string, PostEvent[]>,
  postIds: string[],
): Record<string, PostEvent[]> {
  const wanted = new Set(postIds)
  const out: Record<string, PostEvent[]> = {}
  for (const [postId, events] of Object.entries(audit)) {
    if (!wanted.has(postId)) continue
    const list = events.slice(0, PER_POST_CAP)
    if (list.length > 0) out[postId] = list
  }
  return out
}

async function readFile(key: string): Promise<Record<string, PostEvent[]>> {
  try {
    return normalize(await loadJson<Record<string, PostEvent[]>>(key))
  } catch {
    return {}
  }
}

async function writeFile(key: string, audit: Record<string, PostEvent[]>): Promise<boolean> {
  try {
    return await storeJson(key, audit)
  } catch {
    return false
  }
}

/**
 * Writes to one log are serialised inside this instance.
 *
 * The log is one object, so two appends in the same second would otherwise read the
 * same "before" and the second would erase the first — the same failure notes were
 * split into one object per note to avoid. Across instances this is still last write
 * wins; the cap and the derived sort keep that from corrupting what is left.
 */
const queues = new Map<string, Promise<unknown>>()

function serial<T>(key: string, work: () => Promise<T>): Promise<T> {
  const previous = queues.get(key) ?? Promise.resolve()
  const run = previous.then(work, work)
  const tail = run.then(
    () => undefined,
    () => undefined,
  )
  queues.set(key, tail)
  void tail.then(() => {
    if (queues.get(key) === tail) queues.delete(key)
  })
  return run
}

export async function readAuditForOrg(orgId: string): Promise<Record<string, PostEvent[]>> {
  if (!orgId) return {}
  return readFile(orgKey(orgId))
}

export async function appendAuditEvent(
  orgId: string,
  input: PostEventInput,
): Promise<PostEvent> {
  const event = makeEvent(input)
  if (!orgId) return event

  const key = orgKey(orgId)
  return serial(key, async () => {
    const current = await readFile(key)
    await writeFile(
      key,
      normalize({ ...current, [event.postId]: [event, ...(current[event.postId] ?? [])] }),
    )
    return event
  })
}

/** A client's events are filed against the share, so they exist without a session. */
export async function appendShareAuditEvent(
  shareId: string,
  input: PostEventInput,
): Promise<PostEvent> {
  if (shareId === DEMO_SHARE_ID) return addDemoAuditEvent(input)

  const event = makeEvent(input)
  const key = shareKey(shareId)
  return serial(key, async () => {
    const current = await readFile(key)
    await writeFile(
      key,
      normalize({ ...current, [event.postId]: [event, ...(current[event.postId] ?? [])] }),
    )
    return event
  })
}

/**
 * What this link's reader may see.
 *
 * The share's own log carries everything done through the link — comments and
 * approvals happen with no Buffer session. The organisation's log carries what the
 * owner did. Merging them gives an anonymous client both halves, and the `postIds`
 * filter keeps one client from reading another client's calendar.
 */
export async function readAuditForShare(
  shareId: string,
  postIds: string[],
  opts?: { orgId?: string; demo?: boolean },
): Promise<Record<string, PostEvent[]>> {
  if (postIds.length === 0) return {}
  if (opts?.demo) return forPosts(normalize(demoAudit()), postIds)

  const share = await readFile(shareKey(shareId))
  const org = opts?.orgId ? await readAuditForOrg(opts.orgId) : {}
  return forPosts(mergeAudits(org, share), postIds)
}

/**
 * Everything the owner may see: their organisation's log plus the client's half.
 *
 * Client comments and approvals are written against the share, not the org, because
 * the client has no Buffer session to name one. Without this merge those events would
 * never reach the week's History tab.
 */
export async function readAuditForOwner(
  orgId: string,
  orgName?: string | null,
): Promise<Record<string, PostEvent[]>> {
  const parts: Array<Record<string, PostEvent[]>> = [await readAuditForOrg(orgId)]
  if (orgId) parts.push(await readFile(shareKey(shareIdForOrg(orgId))))
  if (orgName && orgName !== orgId) {
    parts.push(await readFile(shareKey(shareIdForOrg(orgName))))
  }
  return mergeAudits(...parts)
}

/** Demo events live in memory, alongside the demo's notes and approvals. */
export async function recordAuditEvent(
  orgId: string,
  input: PostEventInput,
  opts?: { demo?: boolean },
): Promise<PostEvent> {
  if (opts?.demo) return addDemoAuditEvent(input)
  return appendAuditEvent(orgId, input)
}

/**
 * The demo's log, in the shape `GET /api/audit` returns.
 *
 * Two seeded families meet here: the account's own history (Maya Chen or Meridian
 * Travel posts) and the fixed demo review link's posts. The week and the public link
 * each show the half that belongs to the posts they carry.
 */
export function demoAuditForAccount(
  accountType: 'personal' | 'client',
): Record<string, PostEvent[]> {
  const seeded: Record<string, PostEvent[]> = {}
  for (const [index, event] of seedAuditEvents(accountType).entries()) {
    const postId = event.postId
    ;(seeded[postId] ??= []).push({
      id: `seed-${postId}-${event.kind}-${index}`,
      postId,
      kind: event.kind,
      actor: event.actor,
      actorRole: event.actorRole,
      ...(event.detail ? { detail: event.detail } : {}),
      at: event.at,
    })
  }
  return mergeAudits(normalize(seeded), demoAudit())
}
