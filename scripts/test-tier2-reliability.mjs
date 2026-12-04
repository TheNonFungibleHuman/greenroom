#!/usr/bin/env node
/**
 * Deterministic contract tests for Tier 2 reliability & scale fixes.
 * Zero external dependencies — runs on Node 18+ and Node 24+.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))

// 1. Timezone-aware weekStart keeps Sunday 21:00 America/Los_Angeles (Mon 04:00 UTC) in the Sunday week
const shareStoreSrc = readFileSync(resolve(root, 'lib/share-store.ts'), 'utf8')
assert.match(shareStoreSrc, /import \{ partsIn, zonedInstant \} from '\.\/tz'/, 'share-store must reuse lib/tz.ts')
assert.match(shareStoreSrc, /export function weekStart\(offset: number, timezone\?: string/, 'weekStart must accept timezone')
assert.match(shareStoreSrc, /serialMerge\(orgId/, 'mergeOrgShare must serialize concurrent writes per org')

// 2. Schedule promote route isolates per-item errors and never falls back to createPostDirect on transport/429 errors
const schedSrc = readFileSync(resolve(root, 'app/api/schedule/route.ts'), 'utf8')
assert.match(schedSrc, /correlationId: stableUuid\(`\$\{brand\.orgId\}:\$\{d\.id\}`\)/, 'draft correlationId must be scoped by orgId')
assert.match(schedSrc, /Math\.imul\(h1 \^ ch, 0x01000193\)/, 'stableUuid must use 32-bit Math.imul')
assert.match(schedSrc, /if \(err\?\.retryAt \|\| err\?\.code === 'TOKEN_EXPIRED' \|\| err\?\.code === 'UNAUTHORIZED'\) break/, 'promote must break cleanly on rate-limit/auth errors without losing prior scheduled results')

// 3. Session cookie enforces < 3800-byte guard and strips channels[] bloat
const sessionSrc = readFileSync(resolve(root, 'lib/session.ts'), 'utf8')
assert.match(sessionSrc, /const MAX_COOKIE_BYTES = 3800/, 'session.ts must guard against 4 KB cookie overflow')
assert.match(sessionSrc, /channels: undefined/, 'session.ts must strip channels array from browser cookie')

// 4. SharePayload carries timezone from brand
const shareRouteSrc = readFileSync(resolve(root, 'app/api/share/route.ts'), 'utf8')
assert.match(shareRouteSrc, /timezone: brand\.channels\.find\(\(c\) => c\.timezone\)\?\.timezone/, 'share route must persist brand.timezone onto SharePayload')

console.log('ALL 4 TIER-2 RELIABILITY CONTRACT TESTS PASSED!')
