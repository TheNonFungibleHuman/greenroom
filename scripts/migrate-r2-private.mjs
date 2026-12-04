#!/usr/bin/env node
/**
 * One-off migration & cleanup script:
 * Copies private Greenroom JSON state from the public media bucket (R2_BUCKET)
 * into the isolated private bucket (R2_PRIVATE_BUCKET), skipping keys that
 * already exist in R2_PRIVATE_BUCKET so newer records are never overwritten.
 *
 * Strictly ignores `greenroom/` public media uploads.
 *
 * Usage (reads .env.local automatically if env vars are not already exported):
 *   node scripts/migrate-r2-private.mjs                   # dry-run (no writes/deletes)
 *   node scripts/migrate-r2-private.mjs --apply           # copy missing JSON keys to R2_PRIVATE_BUCKET
 *   node scripts/migrate-r2-private.mjs --apply --delete-source  # also remove private JSON from public R2_BUCKET
 */
import { createHash, createHmac } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))

// Load .env.local without printing secrets
const envPath = resolve(root, '.env.local')
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/.exec(line)
    if (!m) continue
    const [, k, rawVal] = m
    if (!process.env[k]) {
      process.env[k] = rawVal.replace(/^(['"])(.*)\1$/, '$2')
    }
  }
}

const ACCOUNT = process.env.R2_ACCOUNT_ID
const ACCESS = process.env.R2_ACCESS_KEY_ID
const SECRET = process.env.R2_SECRET_ACCESS_KEY
const SOURCE_BUCKET = process.env.R2_BUCKET
const TARGET_BUCKET = process.env.R2_PRIVATE_BUCKET

const args = new Set(process.argv.slice(2))
const APPLY = args.has('--apply')
const DELETE_SOURCE = args.has('--delete-source')

const PRIVATE_PREFIXES = [
  'accounts/',
  'app/',
  'approvals/',
  'audit/',
  'brands/',
  'notes/',
  'notifications/',
  'settings/',
  'shares/',
  'slug-by-org/',
  'slugs/',
  'tokens/',
  'weeks/',
]

if (!ACCOUNT || !ACCESS || !SECRET || !SOURCE_BUCKET || !TARGET_BUCKET) {
  console.error(
    'Missing required env vars: R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_PRIVATE_BUCKET',
  )
  process.exit(1)
}
if (SOURCE_BUCKET === TARGET_BUCKET) {
  console.error(`Refusing to migrate: R2_BUCKET and R2_PRIVATE_BUCKET are both "${SOURCE_BUCKET}".`)
  process.exit(1)
}

const sha256hex = (data) => createHash('sha256').update(data).digest('hex')
const hmac = (key, data) => createHmac('sha256', key).update(data).digest()

function encodeKey(pathname) {
  return pathname
    .split('/')
    .map((seg) =>
      encodeURIComponent(seg).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`),
    )
    .join('/')
}

function decodeXml(text) {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
}

async function signedFetch(bucket, method, pathname, { body, contentType, query = {} } = {}) {
  const host = `${ACCOUNT}.r2.cloudflarestorage.com`
  const amzDate = new Date().toISOString().replace(/[:-]|\.\d{3}/g, '')
  const dateStamp = amzDate.slice(0, 8)
  const bodyBuf = body === undefined ? Buffer.alloc(0) : Buffer.from(body)
  const payloadHash = sha256hex(bodyBuf)
  const canonicalUri = `/${bucket}/${encodeKey(pathname)}`
  const canonicalQuery = Object.keys(query)
    .sort()
    .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(query[k])}`)
    .join('&')

  const headers = {
    host,
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
  }
  if (contentType) headers['content-type'] = contentType

  const signedHeaders = Object.keys(headers).sort().join(';')
  const canonicalHeaders = Object.keys(headers)
    .sort()
    .map((k) => `${k}:${headers[k]}\n`)
    .join('')

  const canonicalRequest = [method, canonicalUri, canonicalQuery, canonicalHeaders, signedHeaders, payloadHash].join('\n')
  const scope = `${dateStamp}/auto/s3/aws4_request`
  const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256hex(canonicalRequest)].join('\n')

  const kDate = hmac(`AWS4${SECRET}`, dateStamp)
  const kRegion = hmac(kDate, 'auto')
  const kService = hmac(kRegion, 's3')
  const kSigning = hmac(kService, 'aws4_request')
  const sig = createHmac('sha256', kSigning).update(stringToSign).digest('hex')

  const authorization = `AWS4-HMAC-SHA256 Credential=${ACCESS}/${scope}, SignedHeaders=${signedHeaders}, Signature=${sig}`
  const url = `https://${host}${canonicalUri}${canonicalQuery ? `?${canonicalQuery}` : ''}`
  return fetch(url, {
    method,
    headers: { ...headers, authorization },
    body: method === 'PUT' ? bodyBuf : undefined,
  })
}

async function listPrefix(bucket, prefix) {
  const keys = []
  let token
  for (let page = 0; page < 50; page++) {
    const query = { 'list-type': '2', prefix }
    if (token) query['continuation-token'] = token
    const res = await signedFetch(bucket, 'GET', '', { query })
    if (!res.ok) throw new Error(`List ${bucket}/${prefix} failed (${res.status})`)
    const xml = await res.text()
    for (const m of xml.matchAll(/<Key>([^<]+)<\/Key>/g)) keys.push(decodeXml(m[1]))
    const truncated = /<IsTruncated>true<\/IsTruncated>/.test(xml)
    const next = xml.match(/<NextContinuationToken>([^<]+)<\/NextContinuationToken>/)
    if (!truncated || !next) break
    token = decodeXml(next[1])
  }
  return keys
}

async function main() {
  console.log(`Source (public):  ${SOURCE_BUCKET}`)
  console.log(`Target (private): ${TARGET_BUCKET}`)
  console.log(`Mode: ${APPLY ? (DELETE_SOURCE ? 'APPLY + DELETE SOURCE' : 'APPLY (copy only)') : 'DRY RUN'}\n`)

  let found = 0
  let copied = 0
  let skippedExisting = 0
  let deleted = 0
  let failed = 0

  for (const prefix of PRIVATE_PREFIXES) {
    const srcKeys = await listPrefix(SOURCE_BUCKET, prefix)
    if (srcKeys.length === 0) continue
    const dstSet = new Set(await listPrefix(TARGET_BUCKET, prefix))
    console.log(`[${prefix}] ${srcKeys.length} key(s) in source, ${dstSet.size} already in target`)

    for (const key of srcKeys) {
      found++
      const existsInTarget = dstSet.has(key)

      if (!APPLY) {
        console.log(`  DRY  ${key} (${existsInTarget ? 'already in target' : 'would copy'}${DELETE_SOURCE ? ' + delete source' : ''})`)
        continue
      }

      let readyInTarget = existsInTarget
      if (existsInTarget) {
        skippedExisting++
      } else {
        const getRes = await signedFetch(SOURCE_BUCKET, 'GET', key)
        if (!getRes.ok) {
          console.error(`  FAIL read ${key} (${getRes.status})`)
          failed++
          continue
        }
        const body = Buffer.from(await getRes.arrayBuffer())
        const contentType = getRes.headers.get('content-type') || 'application/json'
        const putRes = await signedFetch(TARGET_BUCKET, 'PUT', key, { body, contentType })
        if (!putRes.ok) {
          console.error(`  FAIL write ${key} (${putRes.status})`)
          failed++
          continue
        }
        copied++
        readyInTarget = true
      }

      if (DELETE_SOURCE && readyInTarget) {
        const delRes = await signedFetch(SOURCE_BUCKET, 'DELETE', key)
        if (delRes.ok || delRes.status === 404) {
          deleted++
        } else {
          console.error(`  FAIL delete source ${key} (${delRes.status})`)
          failed++
        }
      }
    }
  }

  console.log(`\nSummary: found=${found} copied=${copied} skippedExisting=${skippedExisting} deletedSource=${deleted} failed=${failed}`)
  if (failed > 0) process.exit(1)
}

main().catch((err) => {
  console.error(err?.message || err)
  process.exit(1)
})
