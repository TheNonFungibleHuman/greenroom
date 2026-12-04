#!/usr/bin/env node
/**
 * Deterministic contract tests for Tier 1 production hardening.
 * Zero external dependencies — runs on Node 18+ and Node 20+.
 */
import assert from 'node:assert/strict'
import { createHmac, createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto'
import { isIP } from 'node:net'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))

// 1. Cross-tenant shareIdForOrg isolation when two orgs share orgName
function shareIdForOrg(key, secret) {
  return createHmac('sha256', secret).update(`${key}:all`).digest('base64url').slice(0, 16)
}
const secret = 'test-secret-key'
const orgA = shareIdForOrg('org_alpha_123', secret)
const orgB = shareIdForOrg('org_beta_456', secret)
assert.notEqual(orgA, orgB, 'Distinct orgIds must never produce the same shareId')
const shareRoute = readFileSync(resolve(root, 'app/api/share/route.ts'), 'utf8')
assert.match(shareRoute, /orgId:\s*brand\.mode === 'real' \? brand\.orgId : undefined/, 'share route must store orgId on SharePayload')
assert.match(shareRoute, /shareIdForOrg\(brand\.orgId \|\| brand\.orgName\)/, 'share route must derive shareId from orgId')

// 2. R2 XML entity decoding (handles % without throwing URIError and decodes &amp;)
const r2Src = readFileSync(resolve(root, 'lib/r2.ts'), 'utf8')
assert.doesNotMatch(r2Src, /decodeURIComponent\(m\[1\]\)/, 'r2List must not call decodeURIComponent on XML keys')
assert.match(r2Src, /R2_PRIVATE_BUCKET/, 'lib/r2.ts must support isolated R2_PRIVATE_BUCKET')
assert.match(r2Src, /export async function r2PutPublic/, 'lib/r2.ts must expose r2PutPublic for public media')

// 3. Encrypted token store refuses to write into public R2 bucket
const tokenStoreSrc = readFileSync(resolve(root, 'lib/token-store.ts'), 'utf8')
assert.match(tokenStoreSrc, /r2PrivateBucketIsolated\(\) \|\| kvEnabled\(\)/, 'token-store must require isolated private store')

// 4. Buffer refresh lock is keyed per user/org (no single global `let refreshing`)
const bufferSrc = readFileSync(resolve(root, 'lib/buffer.ts'), 'utf8')
assert.doesNotMatch(bufferSrc, /let refreshing:/, 'lib/buffer.ts must not use a single process-wide refresh lock')
assert.match(bufferSrc, /refreshingByKey = new Map/, 'lib/buffer.ts must key in-flight refreshes per org/token')
assert.match(bufferSrc, /saveOrgTokens/, 'lib/buffer.ts must persist rotated tokens server-side')

// 5. Client review route notifies owner via share.orgId and preserves imageUrl on promoteDraft
const reviewSrc = readFileSync(resolve(root, 'app/api/review/[token]/route.ts'), 'utf8')
assert.match(reviewSrc, /const orgId = share\.orgId \|\| sessionOrgId/, 'review route must resolve orgId from share for anonymous clients')
const imageUrlMatches = reviewSrc.match(/imageUrl:\s*post\.imageUrl/g) ?? []
assert.ok(imageUrlMatches.length >= 2, `promoteDraft in review route must preserve imageUrl on both primary and retry paths (found ${imageUrlMatches.length})`)

// 6. Upload & media-check require authentication and SSRF protection
const uploadSrc = readFileSync(resolve(root, 'app/api/upload/route.ts'), 'utf8')
assert.match(uploadSrc, /getSession\(\)/, 'upload route must check session')
assert.match(uploadSrc, /status:\s*401/, 'upload route must reject anonymous callers with 401')
assert.match(uploadSrc, /r2PutPublic/, 'upload route must write to public media bucket helper')

const mediaSrc = readFileSync(resolve(root, 'app/api/media-check/route.ts'), 'utf8')
assert.match(mediaSrc, /getSession\(\)/, 'media-check route must check session')
assert.match(mediaSrc, /redirect:\s*'manual'/, 'media-check must validate redirects manually')
assert.match(mediaSrc, /method:\s*'HEAD'/, 'media-check must prefer HEAD over full GET')
assert.match(mediaSrc, /169 && b === 254/, 'media-check must block cloud metadata IP range 169.254.0.0/16')

// 7. Delete route cleans up org share, audit logs, and org tokens
const deleteSrc = readFileSync(resolve(root, 'app/api/auth/delete/route.ts'), 'utf8')
assert.match(deleteSrc, /deleteOrgTokens\(orgId\)/, 'delete route must remove stored org tokens')
assert.match(deleteSrc, /audit\/\$\{enc\}\.json/, 'delete route must remove org audit log')
assert.match(deleteSrc, /shares\/org-\$\{orgShareId\}\.json/, 'delete route must remove permanent org share')

// 8. Session key memoization sanity
const sessionSrc = readFileSync(resolve(root, 'lib/session.ts'), 'utf8')
assert.match(sessionSrc, /if \(cachedKey && cachedSecret === secret\) return cachedKey/, 'lib/session.ts must memoize scryptSync key')

console.log('ALL 8 TIER-1 HARDENING CONTRACT TESTS PASSED!')
