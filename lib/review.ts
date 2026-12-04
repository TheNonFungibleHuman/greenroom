import { createHmac, timingSafeEqual } from 'crypto'
import { deflateSync, inflateSync } from 'zlib'

export type SharedPost = {
  id: string
  channelId: string
  service: string
  channelName: string
  dueAt: string
  text: string
  pillar: string
  limit: number
  chars: number
  contentItemId?: string
  /** The attached image travels with the share, or the client sees a post without it. */
  imageUrl?: string
}

export type SharePayload = {
  v: 1
  demo?: boolean
  /** Canonical Buffer organisation id — prevents cross-tenant collisions when two orgs share a name. */
  orgId?: string
  orgName: string
  /** IANA timezone of the organisation so week boundaries match local calendars, not UTC. */
  timezone?: string
  /** The freelancer who shared it — a person, not the brand. */
  ownerName?: string
  weekOffset: number
  posts: SharedPost[]
  ts: number
}

/**
 * A share link is a signed payload, not a database row.
 *
 * The week being reviewed is small — six posts of a few hundred characters — so it
 * travels inside the token. That keeps the client link stateless: no table to
 * migrate, no row to expire, and nothing to clean up when the link is revoked by
 * simply changing the secret. The review thread itself is not stored here at all;
 * it lives in Buffer as notes on the content items, which is where the owner needs
 * to read it anyway.
 */
function secret(): string {
  const s = process.env.SESSION_SECRET
  if (!s) throw new Error('SESSION_SECRET is not set')
  return s
}

function sign(body: string): string {
  return createHmac('sha256', secret()).update(body).digest('base64url')
}

/**
 * The payload is deflated before it is signed.
 *
 * A week of six posts is mostly prose and repeated JSON keys, so plain base64 ran to
 * about 4,000 characters — a link nobody could paste. Deflating first cuts it to a
 * fraction of that and keeps the token self-contained: still no table, no row to
 * expire, nothing to clean up.
 */
export function createShareToken(payload: SharePayload): string {
  const body = deflateSync(Buffer.from(JSON.stringify(payload), 'utf8'), { level: 9 }).toString(
    'base64url',
  )
  return `${body}.${sign(body)}`
}

export function readShareToken(token: string): SharePayload | null {
  const [body, mac] = token.split('.')
  if (!body || !mac) return null
  try {
    const expected = sign(body)
    const a = Buffer.from(mac)
    const b = Buffer.from(expected)
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null

    const raw = Buffer.from(body, 'base64url')
    // Tokens minted before the payload was compressed are still readable.
    let json: string
    try {
      json = inflateSync(raw).toString('utf8')
    } catch {
      json = raw.toString('utf8')
    }

    const parsed = JSON.parse(json) as SharePayload
    if (parsed?.v !== 1 || !Array.isArray(parsed.posts)) return null
    return parsed
  } catch {
    return null
  }
}
