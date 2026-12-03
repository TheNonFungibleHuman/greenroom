import { createHash, createHmac } from 'crypto'

/**
 * Cloudflare R2 over its S3-compatible API.
 *
 * Security boundary:
 * - Public uploaded media (images/videos fetched by Buffer) goes to `R2_MEDIA_BUCKET`
 *   (falling back to `R2_BUCKET`) and is served via `R2_PUBLIC_BASE`.
 * - Private app state JSON (accounts, shares, notes, approvals, audit logs, encrypted
 *   tokens) goes to `R2_PRIVATE_BUCKET` (falling back to `R2_BUCKET` only when no
 *   separate private bucket is configured yet).
 */
const ACCOUNT = process.env.R2_ACCOUNT_ID
const ACCESS = process.env.R2_ACCESS_KEY_ID
const SECRET = process.env.R2_SECRET_ACCESS_KEY
const PRIVATE_BUCKET = process.env.R2_PRIVATE_BUCKET || process.env.R2_BUCKET
const MEDIA_BUCKET = process.env.R2_MEDIA_BUCKET || process.env.R2_BUCKET
const PUBLIC_BASE = (process.env.R2_PUBLIC_BASE ?? '').replace(/\/$/, '')

const REGION = 'auto'
const SERVICE = 's3'

export function r2Enabled(): boolean {
  return Boolean(ACCOUNT && ACCESS && SECRET && PRIVATE_BUCKET)
}

export function r2MediaEnabled(): boolean {
  return Boolean(ACCOUNT && ACCESS && SECRET && MEDIA_BUCKET)
}

/** True only when private JSON state is isolated from the public media bucket. */
export function r2PrivateBucketIsolated(): boolean {
  return Boolean(
    ACCOUNT &&
      ACCESS &&
      SECRET &&
      process.env.R2_PRIVATE_BUCKET &&
      process.env.R2_PRIVATE_BUCKET !== MEDIA_BUCKET,
  )
}

export function r2PublicUrl(pathname: string): string | null {
  return PUBLIC_BASE ? `${PUBLIC_BASE}/${pathname.replace(/^\//, '')}` : null
}

const sha256hex = (data: string | Buffer) => createHash('sha256').update(data).digest('hex')
const hmac = (key: string | Buffer, data: string) => createHmac('sha256', key).update(data).digest()

/** RFC 3986, keeping the slashes that separate key segments. */
function encodeKey(pathname: string): string {
  return pathname
    .split('/')
    .map((seg) => encodeURIComponent(seg).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`))
    .join('/')
}

/** Decode XML character entities returned by S3 ListObjectsV2. */
export function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
}

function amzDates(): { amzDate: string; dateStamp: string } {
  const now = new Date()
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '')
  return { amzDate, dateStamp: amzDate.slice(0, 8) }
}

async function signedFetch(
  bucket: string,
  method: 'GET' | 'PUT' | 'DELETE',
  pathname: string,
  options: { body?: string | Buffer; contentType?: string; query?: Record<string, string> } = {},
): Promise<Response> {
  const host = `${ACCOUNT}.r2.cloudflarestorage.com`
  const { amzDate, dateStamp } = amzDates()

  const bodyBuf = options.body === undefined ? Buffer.alloc(0) : Buffer.from(options.body as never)
  const payloadHash = sha256hex(bodyBuf)

  const canonicalUri = `/${bucket}/${encodeKey(pathname)}`
  const query = options.query ?? {}
  const canonicalQuery = Object.keys(query)
    .sort()
    .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(query[k])}`)
    .join('&')

  const headers: Record<string, string> = {
    host,
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
  }
  if (options.contentType) headers['content-type'] = options.contentType

  const signedHeaders = Object.keys(headers).sort().join(';')
  const canonicalHeaders = Object.keys(headers)
    .sort()
    .map((k) => `${k}:${headers[k]}\n`)
    .join('')

  const canonicalRequest = [
    method,
    canonicalUri,
    canonicalQuery,
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n')

  const credentialScope = `${dateStamp}/${REGION}/${SERVICE}/aws4_request`
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256hex(canonicalRequest),
  ].join('\n')

  const kDate = hmac(`AWS4${SECRET}`, dateStamp)
  const kRegion = hmac(kDate, REGION)
  const kService = hmac(kRegion, SERVICE)
  const kSigning = hmac(kService, 'aws4_request')
  const signature = createHmac('sha256', kSigning).update(stringToSign).digest('hex')

  const authorization =
    `AWS4-HMAC-SHA256 Credential=${ACCESS}/${credentialScope}, ` +
    `SignedHeaders=${signedHeaders}, Signature=${signature}`

  const url = `https://${host}${canonicalUri}${canonicalQuery ? `?${canonicalQuery}` : ''}`

  return fetch(url, {
    method,
    headers: { ...headers, authorization },
    body: method === 'PUT' ? bodyBuf : undefined,
    cache: 'no-store',
  })
}

export async function r2Put(
  pathname: string,
  body: string | Buffer,
  contentType = 'application/json',
): Promise<boolean> {
  if (!r2Enabled() || !PRIVATE_BUCKET) return false
  try {
    const res = await signedFetch(PRIVATE_BUCKET, 'PUT', pathname, { body, contentType })
    return res.ok
  } catch {
    return false
  }
}

/** Put a public media asset (image/video) into the public media bucket. */
export async function r2PutPublic(
  pathname: string,
  body: string | Buffer,
  contentType = 'application/octet-stream',
): Promise<boolean> {
  if (!r2MediaEnabled() || !MEDIA_BUCKET) return false
  try {
    const res = await signedFetch(MEDIA_BUCKET, 'PUT', pathname, { body, contentType })
    return res.ok
  } catch {
    return false
  }
}

export async function r2Get(pathname: string): Promise<string | null> {
  if (!r2Enabled() || !PRIVATE_BUCKET) return null
  try {
    const res = await signedFetch(PRIVATE_BUCKET, 'GET', pathname)
    if (!res.ok) return null
    return await res.text()
  } catch {
    return null
  }
}

/**
 * Like `r2Get`, but tells "not there" apart from "could not ask".
 */
export async function r2GetStrict(pathname: string): Promise<string | null> {
  if (!r2Enabled() || !PRIVATE_BUCKET) return null
  const res = await signedFetch(PRIVATE_BUCKET, 'GET', pathname)
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`R2 read failed (${res.status})`)
  return await res.text()
}

export async function r2Delete(pathname: string): Promise<boolean> {
  if (!r2Enabled() || !PRIVATE_BUCKET) return false
  try {
    const res = await signedFetch(PRIVATE_BUCKET, 'DELETE', pathname)
    return res.ok || res.status === 404
  } catch {
    return false
  }
}

/** Every key under a prefix in the private state bucket. */
export async function r2List(prefix: string): Promise<string[]> {
  if (!r2Enabled() || !PRIVATE_BUCKET) return []
  const keys: string[] = []
  let token: string | undefined

  try {
    for (let page = 0; page < 10; page++) {
      const query: Record<string, string> = { 'list-type': '2', prefix }
      if (token) query['continuation-token'] = token

      const res = await signedFetch(PRIVATE_BUCKET, 'GET', '', { query })
      if (!res.ok) break
      const xml = await res.text()

      for (const m of xml.matchAll(/<Key>([^<]+)<\/Key>/g)) keys.push(decodeXmlEntities(m[1]))
      const truncated = /<IsTruncated>true<\/IsTruncated>/.test(xml)
      const next = xml.match(/<NextContinuationToken>([^<]+)<\/NextContinuationToken>/)
      if (!truncated || !next) break
      token = decodeXmlEntities(next[1])
    }
  } catch {
    /* an unreadable listing is an empty one */
  }

  return keys
}
