import { createHash, createHmac } from 'crypto'

/**
 * Cloudflare R2 over its S3-compatible API.
 *
 * R2 replaces two things at once: the JSON the app stores (shared weeks, notes, the
 * account registry) and the images people attach, because every object gets a public
 * URL. That is why it is preferred here over a key-value service: one provider, one
 * bill, and images stop needing a second home.
 *
 * There is no SDK. S3 requests are signed with AWS Signature Version 4, which is a
 * chain of HMACs over a canonical description of the request. It is about eighty lines
 * and it keeps the dependency count at zero.
 *
 * Required environment:
 *   R2_ACCOUNT_ID       the Cloudflare account id, also part of the endpoint host
 *   R2_ACCESS_KEY_ID    from an R2 API token with Object Read & Write
 *   R2_SECRET_ACCESS_KEY
 *   R2_BUCKET           bucket name
 *   R2_PUBLIC_BASE      public base URL, e.g. https://pub-xxxx.r2.dev (no trailing slash)
 */
const ACCOUNT = process.env.R2_ACCOUNT_ID
const ACCESS = process.env.R2_ACCESS_KEY_ID
const SECRET = process.env.R2_SECRET_ACCESS_KEY
const BUCKET = process.env.R2_BUCKET
const PUBLIC_BASE = (process.env.R2_PUBLIC_BASE ?? '').replace(/\/$/, '')

const REGION = 'auto'
const SERVICE = 's3'

export function r2Enabled(): boolean {
  return Boolean(ACCOUNT && ACCESS && SECRET && BUCKET)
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

function amzDates(): { amzDate: string; dateStamp: string } {
  const now = new Date()
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '')
  return { amzDate, dateStamp: amzDate.slice(0, 8) }
}

async function signedFetch(
  method: 'GET' | 'PUT' | 'DELETE',
  pathname: string,
  options: { body?: string | Buffer; contentType?: string; query?: Record<string, string> } = {},
): Promise<Response> {
  const host = `${ACCOUNT}.r2.cloudflarestorage.com`
  const { amzDate, dateStamp } = amzDates()

  const bodyBuf = options.body === undefined ? Buffer.alloc(0) : Buffer.from(options.body as never)
  const payloadHash = sha256hex(bodyBuf)

  const canonicalUri = `/${BUCKET}/${encodeKey(pathname)}`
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
  if (!r2Enabled()) return false
  try {
    const res = await signedFetch('PUT', pathname, { body, contentType })
    return res.ok
  } catch {
    return false
  }
}

export async function r2Get(pathname: string): Promise<string | null> {
  if (!r2Enabled()) return null
  try {
    const res = await signedFetch('GET', pathname)
    if (!res.ok) return null
    return await res.text()
  } catch {
    return null
  }
}

/**
 * Like `r2Get`, but tells "not there" apart from "could not ask".
 *
 * `r2Get` answering null for both is right when the only consequence is showing nothing.
 * It is wrong when the answer decides whether a record gets written, because a dropped
 * request then reads as "this account has never been here".
 */
export async function r2GetStrict(pathname: string): Promise<string | null> {
  if (!r2Enabled()) return null
  const res = await signedFetch('GET', pathname)
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`R2 read failed (${res.status})`)
  return await res.text()
}

export async function r2Delete(pathname: string): Promise<boolean> {
  if (!r2Enabled()) return false
  try {
    const res = await signedFetch('DELETE', pathname)
    return res.ok || res.status === 404
  } catch {
    return false
  }
}

/** Every key under a prefix. Used to read a shared week's notes without an index. */
export async function r2List(prefix: string): Promise<string[]> {
  if (!r2Enabled()) return []
  const keys: string[] = []
  let token: string | undefined

  try {
    for (let page = 0; page < 10; page++) {
      const query: Record<string, string> = { 'list-type': '2', prefix }
      if (token) query['continuation-token'] = token

      const res = await signedFetch('GET', '', { query })
      if (!res.ok) break
      const xml = await res.text()

      for (const m of xml.matchAll(/<Key>([^<]+)<\/Key>/g)) keys.push(decodeURIComponent(m[1]))
      const truncated = /<IsTruncated>true<\/IsTruncated>/.test(xml)
      const next = xml.match(/<NextContinuationToken>([^<]+)<\/NextContinuationToken>/)
      if (!truncated || !next) break
      token = next[1]
    }
  } catch {
    /* an unreadable listing is an empty one */
  }

  return keys
}
