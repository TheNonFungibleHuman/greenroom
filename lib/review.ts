import { createHmac, timingSafeEqual } from 'crypto'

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
}

export type SharePayload = {
  v: 1
  demo?: boolean
  orgName: string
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

export function createShareToken(payload: SharePayload): string {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')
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
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as SharePayload
    if (parsed?.v !== 1 || !Array.isArray(parsed.posts)) return null
    return parsed
  } catch {
    return null
  }
}
