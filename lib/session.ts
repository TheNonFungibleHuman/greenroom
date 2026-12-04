import { cookies } from 'next/headers'
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'crypto'

const COOKIE = 'gr_session'
const MAX_AGE = 60 * 60 * 24 * 30

export type SessionTokens = { access: string; refresh?: string; expiresAt: number }

export type Session = {
  mode?: 'demo' | 'real'
  accountType?: 'personal' | 'client'
  /** Whether the person arrived through sign up or sign in. */
  intent?: 'signup' | 'signin'
  oauth?: { verifier: string; state: string }
  tokens?: SessionTokens
  orgId?: string
  orgName?: string
  channels?: Array<{ id: string; name: string; service: string; descriptor?: string }>
  readAt?: number
}

let cachedSecret: string | null = null
let cachedKey: Buffer | null = null

function key(): Buffer {
  const secret = process.env.SESSION_SECRET
  if (!secret) {
    // A missing secret must fail loudly: silently signing with a default would let
    // anyone forge a session, and this product holds a Buffer token.
    throw new Error('SESSION_SECRET is not set')
  }
  if (cachedKey && cachedSecret === secret) return cachedKey
  cachedKey = scryptSync(secret, 'greenroom-session', 32)
  cachedSecret = secret
  return cachedKey
}

export function encryptPayload(data: unknown): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key(), iv)
  const body = Buffer.concat([cipher.update(JSON.stringify(data), 'utf8'), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64url')
}

export function decryptPayload<T>(blob: string): T | null {
  try {
    const buf = Buffer.from(blob, 'base64url')
    if (buf.length < 29) return null
    const decipher = createDecipheriv('aes-256-gcm', key(), buf.subarray(0, 12))
    decipher.setAuthTag(buf.subarray(12, 28))
    const json = Buffer.concat([decipher.update(buf.subarray(28)), decipher.final()]).toString('utf8')
    return JSON.parse(json) as T
  } catch {
    return null
  }
}

export async function getSession(): Promise<Session> {
  const store = await cookies()
  const raw = store.get(COOKIE)?.value
  if (!raw) return {}
  return decryptPayload<Session>(raw) ?? {}
}

const MAX_COOKIE_BYTES = 3800

export async function setSession(next: Session): Promise<void> {
  const store = await cookies()
  // Never let cached channel arrays silently blow past the 4,096-byte browser cookie cap.
  let slim: Session = next.channels ? { ...next, channels: undefined } : next
  let value = encryptPayload(slim)
  if (Buffer.byteLength(value, 'utf8') > MAX_COOKIE_BYTES && slim.orgName) {
    slim = { ...slim, orgName: slim.orgName.slice(0, 80) }
    value = encryptPayload(slim)
  }
  store.set(COOKIE, value, {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: MAX_AGE,
  })
}

export async function patchSession(patch: Partial<Session>): Promise<Session> {
  const next = { ...(await getSession()), ...patch }
  await setSession(next)
  return next
}

export async function clearSession(): Promise<void> {
  const store = await cookies()
  store.set(COOKIE, '', { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 0 })
}

export function base64url(buf: Buffer): string {
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
