import { createHmac, randomBytes } from 'crypto'
import type { SharePayload } from './review'
import { kvDel, kvEnabled, kvGetJson, kvHGetAll, kvHSet, kvSetJson } from './kv'
import { r2Delete, r2Enabled, r2Get, r2List, r2Put } from './r2'
import { partsIn, zonedInstant } from './tz'

const TOKEN = () => process.env.BLOB_READ_WRITE_TOKEN
const BASE = 'https://blob.vercel-storage.com'

/**
 * The HMAC key for derived share ids. A missing secret must fail loudly rather than
 * silently signing with a guessable default, matching `lib/session.ts` and `lib/review.ts`.
 */
function secret(): string {
  const s = process.env.SESSION_SECRET
  if (!s) throw new Error('SESSION_SECRET is not set')
  return s
}

export type StoredNote = {
  id: string
  postId: string
  authorName: string
  authorRole?: 'client' | 'owner'
  text: string
  createdAt: string
}

/** A share id: short enough to paste, long enough that guessing one is hopeless. */
export function newShareId(): string {
  return randomBytes(11).toString('base64url')
}

/**
 * The id for one account's week.
 *
 * It is derived, not random, so sharing the same week again overwrites the same
 * object and the link the client already has keeps working. A random id per share
 * would mean the client's bookmarked link silently froze on an old calendar.
 */
export function shareIdFor(orgName: string, weekOffset: number): string {
  return createHmac('sha256', secret())
    .update(`${orgName}:${weekOffset}`)
    .digest('base64url')
    .slice(0, 16)
}

export function isShareId(value: string): boolean {
  return /^[A-Za-z0-9_-]{7,24}$/.test(value)
}

export async function putJson(pathname: string, data: unknown, maxAge = 30): Promise<boolean> {
  const token = TOKEN()
  if (!token) return false
  const res = await fetch(`${BASE}/${pathname}`, {
    method: 'PUT',
    headers: {
      authorization: `Bearer ${token}`,
      'x-content-type': 'application/json',
      'x-api-version': '7',
      'x-add-random-suffix': '0',
      'x-cache-control-max-age': String(maxAge),
    },
    body: JSON.stringify(data),
  })
  return res.ok
}

/** Remove an object. Best effort: a read-only or suspended store just leaves it. */export async function deleteJson(pathname: string): Promise<boolean> {
  const token = TOKEN()
  if (!token) return false
  try {
    const res = await fetch(`${BASE}/${pathname}`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${token}`, 'x-api-version': '7' },
    })
    return res.ok
  } catch {
    return false
  }
}
export async function getJson<T>(pathname: string): Promise<T | null> {  const token = TOKEN()
  if (!token) return null
  try {
    // The store is public, so the object can be read by URL — but the host is only
    // known at write time, so ask the store where this pathname landed.
    const listed = await fetch(`${BASE}?prefix=${pathname}&limit=1&ts=${Date.now()}`, {
      headers: { authorization: `Bearer ${token}`, 'x-api-version': '7' },
      cache: 'no-store',
    })
    if (!listed.ok) return null
    const body = (await listed.json()) as { blobs?: Array<{ url?: string }> }
    const url = body.blobs?.[0]?.url
    if (!url) return null

    // A cache-buster is not optional here. The public object is served through a CDN,
    // so a note written a second ago would otherwise come back as the version before
    // it — which is exactly what made the note count sit still.
    const res = await fetch(`${url}${url.includes('?') ? '&' : '?'}ts=${Date.now()}`, {
      cache: 'no-store',
    })
    if (!res.ok) return null
    return (await res.json()) as T
  } catch {
    return null
  }
}

/**
 * A shared calendar lives on Blob, not in the link.
 *
 * The link used to carry the whole week inside it — about 1,700 characters even
 * deflated. That is a link nobody can paste into a chat. Storing the payload and
 * handing out a short id keeps the URL small and, more usefully, lets the client's
 * page re-read it, so a calendar the owner keeps editing stays current.
 *
 * Returns null when no store is attached, and the caller falls back to a signed
 * token so sharing never simply stops working.
 */
/**
 * Save under an id the caller chose.
 *
 * `saveShare` derives the id from the organisation and week, so re-sharing a week
 * overwrites the same object and an existing link keeps working. A demo has no such
 * identity — every share should be its own address — so it passes its own id.
 */
export async function saveShareAs(id: string, payload: SharePayload): Promise<boolean> {
  if (!isShareId(id)) return false
  if (r2Enabled()) return r2Put(`shares/${id}.json`, JSON.stringify(payload))
  if (kvEnabled()) return kvSetJson(`shares:${id}`, payload)
  return putJson(`shares/${id}.json`, payload)
}
export async function saveShare(payload: SharePayload): Promise<string | null> {
  const id = shareIdFor(payload.orgId || payload.orgName, payload.weekOffset)
  // The week's own record is still written: it is how the week knows what it shares, and
  // it is the source for the organisation-wide merge below.
  const ok = await writeShare(id, payload)
  if (ok) await mergeOrgShare(payload).catch(() => false)
  return ok ? id : null
}

async function writeShare(id: string, payload: SharePayload): Promise<boolean> {
  if (r2Enabled()) return r2Put(`shares/${id}.json`, JSON.stringify(payload))
  if (kvEnabled()) return kvSetJson(`shares:${id}`, payload)
  return putJson(`shares/${id}.json`, payload)
}

/* ------------------------------------------------------------------ *
 * One link per organisation, for life.
 *
 * A week used to be the unit of sharing, so a new week meant a new address and a post
 * "vanished" when it was really on the other link. There is now one address per
 * organisation: everything sent lives on it, and the page's calendar pages through
 * months rather than weeks.
 * ------------------------------------------------------------------ */

/** The organisation's permanent link id. */
export function shareIdForOrg(orgName: string): string {
  return createHmac('sha256', secret())
    .update(`${orgName}:all`)
    .digest('base64url')
    .slice(0, 16)
}

const orgKey = (orgId: string) => `shares/org-${orgId}.json`

/** Posts older than this fall off the link; the app still holds them. */
const TWELVE_WEEKS = 12 * 7 * 86_400_000

/** The Monday 00:00 instant (in the org's IANA timezone, or UTC fallback) a week offset begins at. */
export function weekStart(offset: number, timezone?: string, now: Date = new Date()): number {
  if (timezone) {
    try {
      const local = partsIn(timezone, now)
      const mondayDay = local.day - local.weekday + offset * 7
      return zonedInstant(timezone, local.year, local.monthIndex, mondayDay, 0, 0).getTime()
    } catch {
      /* invalid IANA zone falls back to UTC */
    }
  }
  const dow = (now.getUTCDay() + 6) % 7
  const monday =
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - dow * 86_400_000
  return monday + offset * 7 * 86_400_000
}

const mergeQueues = new Map<string, Promise<unknown>>()

function serialMerge<T>(key: string, work: () => Promise<T>): Promise<T> {
  const previous = mergeQueues.get(key) ?? Promise.resolve()
  const run = previous.then(work, work)
  const tail = run.then(
    () => undefined,
    () => undefined,
  )
  mergeQueues.set(key, tail)
  void tail.then(() => {
    if (mergeQueues.get(key) === tail) mergeQueues.delete(key)
  })
  return run
}

/**
 * Fold one week into the organisation's link (serialized per org in-process).
 *
 * The week's own range is replaced rather than merged by id, so deleting a post from the
 * week also takes it off the link. Everything older than twelve weeks is dropped.
 */
async function mergeOrgShare(payload: SharePayload): Promise<boolean> {
  const orgId = shareIdForOrg(payload.orgId || payload.orgName)
  return serialMerge(orgId, async () => {
    const existing = await loadJson<SharePayload>(orgKey(orgId)).catch(() => null)

    const tz = payload.timezone || existing?.timezone
    const start = weekStart(payload.weekOffset, tz)
    const end = weekStart(payload.weekOffset + 1, tz)
  const kept = (existing?.posts ?? []).filter((p) => {
    const at = Date.parse(p.dueAt)
    return !(at >= start && at < end)
  })

  const cutoff = Date.now() - TWELVE_WEEKS
  const posts = [...kept, ...payload.posts]
    .filter((p) => Date.parse(p.dueAt) >= cutoff)
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt))

    return storeJson(orgKey(orgId), {
      ...payload,
      weekOffset: 0,
      posts,
      ts: Date.now(),
    })
  })
}

export async function readOrgShare(orgId: string): Promise<SharePayload | null> {
  return loadJson<SharePayload>(orgKey(orgId)).catch(() => null)
}

export async function readShare(id: string): Promise<SharePayload | null> {
  if (!isShareId(id)) return null
  if (r2Enabled()) {
    const raw = await r2Get(`shares/${id}.json`)
    if (raw) {
      try {
        return JSON.parse(raw) as SharePayload
      } catch {
        /* fall through to the other backends */
      }
    }
  }
  if (kvEnabled()) {
    const hit = await kvGetJson<SharePayload>(`shares:${id}`)
    if (hit) return hit
  }
  return getJson<SharePayload>(`shares/${id}.json`)
}

/** Notes are keyed by post so the owner can see them next to the post they are about. */
export type NotesByPost = Record<string, StoredNote[]>

/**
 * Read every note on a shared calendar.
 *
 * Notes are stored one object per note, not one array for all of them. An array
 * means read-modify-write, and two notes written in the same second both read the
 * same "before" — so the second write erases the first, silently, and the count on
 * the owner's card never reaches two. One object per note has no such failure mode.
 */
export async function readNotes(id: string): Promise<NotesByPost> {
  if (!isShareId(id)) return {}

  if (r2Enabled()) {
    const keys = await r2List(`notes/${id}/`)
    const raws = await Promise.all(keys.map((k) => r2Get(k)))
    const byPost: NotesByPost = {}
    for (const raw of raws) {
      if (!raw) continue
      try {
        const n = JSON.parse(raw) as StoredNote
        if (n?.postId) (byPost[n.postId] ??= []).push(n)
      } catch {
        /* a corrupt object should not hide the rest */
      }
    }
    for (const key of Object.keys(byPost)) {
      byPost[key].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    }
    return byPost
  }

  if (kvEnabled()) {
    // One field per note, so a HGETALL is the whole conversation and no write can
    // clobber another.
    const flat = await kvHGetAll(`notes:${id}`)
    const byPost: NotesByPost = {}
    for (const raw of Object.values(flat)) {
      try {
        const n = JSON.parse(raw) as StoredNote
        if (n?.postId) (byPost[n.postId] ??= []).push(n)
      } catch {
        /* a corrupt field should not hide the rest */
      }
    }
    for (const key of Object.keys(byPost)) {
      byPost[key].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    }
    return byPost
  }

  // The Vercel Blob path, which needs its token.
  const token = TOKEN()
  if (!token) return {}

  const byPost: NotesByPost = {}

  const collect = (list: StoredNote[]) => {
    for (const n of list) {
      if (!n?.postId) continue
      ;(byPost[n.postId] ??= []).push(n)
    }
  }

  try {
    // The current shape: one object per note.
    const listed = await fetch(`${BASE}?prefix=shares/${id}/notes/&limit=1000&ts=${Date.now()}`, {
      headers: { authorization: `Bearer ${token}`, 'x-api-version': '7' },
      cache: 'no-store',
    })
    if (listed.ok) {
      const body = (await listed.json()) as { blobs?: Array<{ url?: string }> }
      const urls = (body.blobs ?? []).map((b) => b.url).filter(Boolean) as string[]
      const fetched = await Promise.all(
        urls.map(async (u) => {
          try {
            const r = await fetch(`${u}${u.includes('?') ? '&' : '?'}ts=${Date.now()}`, {
              cache: 'no-store',
            })
            return r.ok ? ((await r.json()) as StoredNote) : null
          } catch {
            return null
          }
        }),
      )
      collect(fetched.filter(Boolean) as StoredNote[])
    }

    // The older single-file shape, still read so existing links keep their notes.
    const legacy = await getJson<NotesByPost>(`shares/${id}.notes.json`)
    if (legacy) for (const list of Object.values(legacy)) collect(list)
  } catch {
    /* an unreadable store should not break the page */
  }

  for (const key of Object.keys(byPost)) {
    byPost[key].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  }
  return byPost
}

/**
 * A note the client left.
 *
 * In live mode this is also written to Buffer as a note on the content item, which
 * is where the owner would actually read it. The copy here is what makes the
 * conversation visible in the demo, and what lets the owner's week show that a note
 * exists at all without polling Buffer for every post.
 */
export async function appendNote(
  id: string,
  note: { postId: string; authorName: string; authorRole?: 'client' | 'owner'; text: string },
): Promise<StoredNote | null> {
  if (!isShareId(id)) return null

  const stored: StoredNote = {
    id: randomBytes(9).toString('base64url'),
    postId: note.postId,
    authorName: note.authorName,
    ...(note.authorRole ? { authorRole: note.authorRole } : {}),
    text: note.text,
    createdAt: new Date().toISOString(),
  }

  if (r2Enabled()) {
    const key = `notes/${id}/${stored.id}.json`
    const ok = await r2Put(key, JSON.stringify(stored))
    return ok ? stored : null
  }

  if (kvEnabled()) {
    const ok = await kvHSet(`notes:${id}`, stored.id, JSON.stringify(stored))
    return ok ? stored : null
  }

  // One object per note: a write can never overwrite another note.
  const ok = await putJson(`shares/${id}/notes/${stored.id}.json`, stored, 0)
  return ok ? stored : null
}

/**
 * Approvals.
 *
 * The client approving is the promise the whole product is built on, and it used to be
 * answered with `simulated: true` and recorded nowhere — so the owner's week could never
 * show that a post had been signed off. Keyed by post id, so approving twice overwrites
 * rather than piling up.
 */
export type ApprovalRecord = { postId: string; approvedAt: string }

export async function approvePost(id: string, postId: string): Promise<boolean> {
  if (!isShareId(id) || !postId) return false
  const record: ApprovalRecord = { postId, approvedAt: new Date().toISOString() }
  const raw = JSON.stringify(record)

  if (r2Enabled()) return r2Put(`approvals/${id}/${postId}.json`, raw)
  if (kvEnabled()) return kvHSet(`approvals:${id}`, postId, raw)
  return putJson(`shares/${id}/approvals/${postId}.json`, record, 0)
}

/** The post ids this client has approved. */
export async function readApprovals(id: string): Promise<string[]> {
  if (!isShareId(id)) return []

  const collect = (values: string[]): string[] => {
    const out = new Set<string>()
    for (const raw of values) {
      try {
        const a = JSON.parse(raw) as ApprovalRecord
        if (a?.postId) out.add(a.postId)
      } catch {
        /* a corrupt object should not hide the rest */
      }
    }
    return [...out]
  }

  if (r2Enabled()) {
    const keys = await r2List(`approvals/${id}/`)
    const raws = await Promise.all(keys.map((k) => r2Get(k)))
    return collect(raws.filter(Boolean) as string[])
  }

  if (kvEnabled()) {
    const flat = await kvHGetAll(`approvals:${id}`)
    return collect(Object.values(flat))
  }

  const token = TOKEN()
  if (!token) return []
  try {
    const listed = await fetch(`${BASE}?prefix=shares/${id}/approvals/&limit=1000&ts=${Date.now()}`, {
      headers: { authorization: `Bearer ${token}`, 'x-api-version': '7' },
      cache: 'no-store',
    })
    if (!listed.ok) return []
    const body = (await listed.json()) as { blobs?: Array<{ url?: string }> }
    const urls = (body.blobs ?? []).map((b) => b.url).filter(Boolean) as string[]
    const raws = await Promise.all(
      urls.map(async (u) => {
        try {
          const r = await fetch(`${u}${u.includes('?') ? '&' : '?'}ts=${Date.now()}`, {
            cache: 'no-store',
          })
          return r.ok ? await r.text() : null
        } catch {
          return null
        }
      }),
    )
    return collect(raws.filter(Boolean) as string[])
  } catch {
    return []
  }
}

/**
 * Any JSON object, on whichever store this deployment actually has.
 *
 * `putJson`/`getJson` speak to Vercel Blob only. That is fine where Blob is the store,
 * but a deployment wired to R2 or KV silently fails every write through them — which is
 * how the first version of the week store returned `saved: false` and lost the plan.
 * These follow the same order as `lib/accounts.ts`, so one path works everywhere.
 */
export async function storeJson(pathname: string, data: unknown): Promise<boolean> {
  if (r2Enabled()) return r2Put(pathname, JSON.stringify(data))
  if (kvEnabled()) return kvSetJson(pathname.replace(/\//g, ':'), data)
  return putJson(pathname, data, 0)
}

export async function loadJson<T>(pathname: string): Promise<T | null> {
  if (r2Enabled()) {
    const raw = await r2Get(pathname)
    if (raw) {
      try {
        return JSON.parse(raw) as T
      } catch {
        /* fall through to the other backends */
      }
    }
  }
  if (kvEnabled()) {
    const hit = await kvGetJson<T>(pathname.replace(/\//g, ':'))
    if (hit) return hit
  }
  return getJson<T>(pathname)
}

/**
 * Remove an object from whichever store is attached.
 *
 * Sign-out leaves everything in place on purpose, but deleting an account must not —
 * a re-signup with the same Buffer organisation was inheriting the previous plan, its
 * brand and its "already sent" set, which surfaced as a caused-by-nothing "1 cleared".
 */
export async function deleteStored(pathname: string): Promise<boolean> {
  if (r2Enabled()) {
    const done = await r2Delete(pathname)
    if (done) return true
  }
  if (kvEnabled()) {
    const done = await kvDel(pathname.replace(/\//g, ':'))
    if (done) return true
  }
  return deleteJson(pathname)
}


/* ------------------------------------------------------------------ *
 * Editable client review link backhalves (/r/<custom-slug>).
 *
 * The canonical storage key remains `shareIdForOrg(orgId)` so changing a
 * custom backhalf never moves notes, approvals, or audit history, and the
 * original `/r/<shareId>` bookmark continues working forever.
 * ------------------------------------------------------------------ */

export type SlugRecord = {
  slug: string
  orgId: string
  shareId: string
  updatedAt: string
}

const RESERVED_SLUGS = new Set([
  'demo',
  'api',
  'admin',
  'week',
  'calendar',
  'profile',
  'settings',
  'signin',
  'signup',
  'signout',
  'who',
  'reading',
  'voice',
  'pillars',
  'schedule',
  'review',
  'share',
  'new',
  'edit',
  'login',
  'logout',
  'health',
  'status',
])

const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/

export function normalizeReviewSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\/[^/]+/i, '')
    .replace(/^\/?r\//i, '')
    .replace(/^\/+|\/+$/g, '')
}

export function validateReviewSlug(
  raw: string,
): { ok: true; slug: string } | { ok: false; error: string } {
  const slug = normalizeReviewSlug(raw)
  if (!slug) return { ok: false, error: 'Enter a link backhalf (3-40 letters, numbers, or hyphens).' }
  if (slug.length < 3 || slug.length > 40) {
    return { ok: false, error: 'Backhalf must be between 3 and 40 characters.' }
  }
  if (!SLUG_RE.test(slug) || slug.includes('--')) {
    return {
      ok: false,
      error: 'Use lowercase letters, numbers, and single hyphens only (no leading or trailing hyphen).',
    }
  }
  if (RESERVED_SLUGS.has(slug)) {
    return { ok: false, error: `"${slug}" is reserved. Choose a different backhalf.` }
  }
  return { ok: true, slug }
}

const slugKey = (slug: string) => `slugs/${slug}.json`
const orgSlugKey = (orgId: string) => `slug-by-org/${encodeURIComponent(orgId)}.json`

export async function readOrgSlug(orgId: string): Promise<string | null> {
  if (!orgId) return null
  const rec = await loadJson<{ slug?: string }>(orgSlugKey(orgId)).catch(() => null)
  return typeof rec?.slug === 'string' && rec.slug ? rec.slug : null
}

/** Resolve a custom backhalf to its full SlugRecord, or null if not a custom slug. */
export async function resolveReviewSlugRecord(token: string): Promise<SlugRecord | null> {
  const slug = normalizeReviewSlug(token)
  if (!slug || !SLUG_RE.test(slug) || RESERVED_SLUGS.has(slug)) return null
  const rec = await loadJson<SlugRecord>(slugKey(slug)).catch(() => null)
  return rec?.shareId && isShareId(rec.shareId) ? rec : null
}

/** Resolve a custom backhalf to its canonical org shareId, or null if not a custom slug. */
export async function resolveReviewSlug(token: string): Promise<string | null> {
  const rec = await resolveReviewSlugRecord(token)
  return rec?.shareId ?? null
}

export async function setOrgSlug(
  orgId: string,
  rawSlug: string,
): Promise<{ ok: true; slug: string; shareId: string } | { ok: false; status: number; error: string }> {
  if (!orgId) return { ok: false, status: 401, error: 'Not signed in.' }
  const checked = validateReviewSlug(rawSlug)
  if (!checked.ok) return { ok: false, status: 400, error: checked.error }

  const { slug } = checked
  const shareId = shareIdForOrg(orgId)

  const existing = await loadJson<SlugRecord>(slugKey(slug)).catch(() => null)
  if (existing && existing.orgId !== orgId) {
    return { ok: false, status: 409, error: `"/r/${slug}" is already taken.` }
  }

  const previousSlug = await readOrgSlug(orgId)
  const record: SlugRecord = {
    slug,
    orgId,
    shareId,
    updatedAt: new Date().toISOString(),
  }

  const wroteSlug = await storeJson(slugKey(slug), record)
  const wroteOrg = wroteSlug ? await storeJson(orgSlugKey(orgId), { slug }) : false
  if (!wroteSlug || !wroteOrg) {
    return { ok: false, status: 502, error: 'Could not save the custom link right now.' }
  }

  if (previousSlug && previousSlug !== slug) {
    await deleteStored(slugKey(previousSlug)).catch(() => false)
  }

  return { ok: true, slug, shareId }
}

export async function clearOrgSlug(orgId: string): Promise<boolean> {
  if (!orgId) return false
  const previous = await readOrgSlug(orgId)
  if (previous) await deleteStored(slugKey(previous)).catch(() => false)
  return deleteStored(orgSlugKey(orgId)).catch(() => false)
}
