import { createHmac, randomBytes } from 'crypto'
import type { SharePayload } from './review'

const TOKEN = () => process.env.BLOB_READ_WRITE_TOKEN
const BASE = 'https://blob.vercel-storage.com'

export type StoredNote = {
  id: string
  postId: string
  authorName: string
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
  return createHmac('sha256', process.env.SESSION_SECRET ?? 'greenroom')
    .update(`${orgName}:${weekOffset}`)
    .digest('base64url')
    .slice(0, 16)
}

export function isShareId(value: string): boolean {
  return /^[A-Za-z0-9_-]{14,24}$/.test(value)
}

async function putJson(pathname: string, data: unknown, maxAge = 30): Promise<boolean> {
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

async function getJson<T>(pathname: string): Promise<T | null> {
  const token = TOKEN()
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
export async function saveShare(payload: SharePayload): Promise<string | null> {
  const id = shareIdFor(payload.orgName, payload.weekOffset)
  const ok = await putJson(`shares/${id}.json`, payload)
  return ok ? id : null
}

export async function readShare(id: string): Promise<SharePayload | null> {
  if (!isShareId(id)) return null
  return getJson<SharePayload>(`shares/${id}.json`)
}

/** Notes are keyed by post so the owner can see them next to the post they are about. */
export type NotesByPost = Record<string, StoredNote[]>

export async function readNotes(id: string): Promise<NotesByPost> {
  if (!isShareId(id)) return {}
  return (await getJson<NotesByPost>(`shares/${id}.notes.json`)) ?? {}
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
  note: { postId: string; authorName: string; text: string },
): Promise<StoredNote | null> {
  if (!isShareId(id)) return null

  const stored: StoredNote = {
    id: randomBytes(6).toString('base64url'),
    postId: note.postId,
    authorName: note.authorName,
    text: note.text,
    createdAt: new Date().toISOString(),
  }

  // Read-modify-write against a shared object, so it can lose: two notes written in
  // the same second each read the same "before", and the second write erases the
  // first. Writing, then reading back to check the note survived, and retrying, is
  // cheap and turns a silent loss into a correct append.
  for (let attempt = 0; attempt < 4; attempt++) {
    const existing = await readNotes(id)
    const before = existing[note.postId]?.length ?? 0
    const next: NotesByPost = {
      ...existing,
      [note.postId]: [...(existing[note.postId] ?? []), stored],
    }

    // Notes must be readable the moment they are written, so this file is not cached.
    if (!(await putJson(`shares/${id}.notes.json`, next, 0))) continue

    const check = await readNotes(id)
    if ((check[note.postId]?.length ?? 0) > before) return stored
  }

  return null
}
