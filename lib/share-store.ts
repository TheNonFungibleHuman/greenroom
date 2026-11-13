import { createHmac, randomBytes } from 'crypto'
import type { SharePayload } from './review'

const TOKEN = () => process.env.BLOB_READ_WRITE_TOKEN
const BASE = 'https://blob.vercel-storage.com'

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
  const token = TOKEN()
  if (!token) return null

  const id = shareIdFor(payload.orgName, payload.weekOffset)
  const res = await fetch(`${BASE}/shares/${id}.json`, {
    method: 'PUT',
    headers: {
      authorization: `Bearer ${token}`,
      'x-content-type': 'application/json',
      'x-api-version': '7',
      // Deterministic path: the id is the address, so no random suffix.
      'x-add-random-suffix': '0',
      // Short cache so a client reloading the page sees the newest calendar.
      'x-cache-control-max-age': '30',
    },
    body: JSON.stringify(payload),
  })

  if (!res.ok) return null
  return id
}

export async function readShare(id: string): Promise<SharePayload | null> {
  const token = TOKEN()
  if (!token || !isShareId(id)) return null

  try {
    // The store is public, so the object can be read by URL — but the host is only
    // known at write time, so ask the store where this id landed.
    const listed = await fetch(`${BASE}?prefix=shares/${id}.json&limit=1`, {
      headers: { authorization: `Bearer ${token}`, 'x-api-version': '7' },
      cache: 'no-store',
    })
    if (!listed.ok) return null

    const body = (await listed.json()) as { blobs?: Array<{ url?: string }> }
    const url = body.blobs?.[0]?.url
    if (!url) return null

    const res = await fetch(url, { cache: 'no-store' })
    if (!res.ok) return null
    return (await res.json()) as SharePayload
  } catch {
    return null
  }
}
