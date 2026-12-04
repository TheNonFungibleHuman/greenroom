#!/usr/bin/env node
/**
 * Deterministic contract tests for Tier 3 performance & Buffer quota protection.
 * Zero external dependencies — runs on Node 18+ and Node 24+.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))

// 1. /api/review/[token] defaults to 0 Buffer listNotes calls unless ?sync=1 is passed, and rate-limits comments
const reviewSrc = readFileSync(resolve(root, 'app/api/review/[token]/route.ts'), 'utf8')
assert.match(reviewSrc, /const syncBuffer = url\.searchParams\.get\('sync'\) === '1'/, 'review GET must gate Buffer listNotes behind ?sync=1')
const reviewLoaderSrc = readFileSync(resolve(root, 'lib/review-loader.ts'), 'utf8')
assert.match(reviewLoaderSrc, /else if \(!share\.demo && syncBuffer\)/, 'review loader must not hit Buffer on default cold loads')
assert.match(reviewSrc, /allowComment\(storeId\)/, 'review POST must rate-limit anonymous comments')
assert.match(reviewSrc, /status:\s*429/, 'review POST must return 429 on comment spam')

// 2. Brand cache is patched in place on promote and kept warm on draft
const dataSrc = readFileSync(resolve(root, 'lib/data.ts'), 'utf8')
assert.match(dataSrc, /export async function patchBrandPosts/, 'lib/data.ts must export patchBrandPosts')
const schedSrc = readFileSync(resolve(root, 'app/api/schedule/route.ts'), 'utf8')
assert.match(schedSrc, /patchBrandPosts\(brand\.orgId, brand\.accountType, newlyScheduled\)/, 'promote must patch Brand.posts in place')

// 3. Week & NotificationBell pollers pause when document.hidden is true and resume on visibilitychange
const weekSrc = readFileSync(resolve(root, 'app/week/page.tsx'), 'utf8')
assert.match(weekSrc, /if \(document\.hidden\) return/, 'week pollers must pause when tab is hidden')
assert.match(weekSrc, /visibilitychange/, 'week pollers must refresh on visibilitychange')

const bellSrc = readFileSync(resolve(root, 'components/NotificationBell.tsx'), 'utf8')
assert.match(bellSrc, /if \(!document\.hidden\) void load\(\)/, 'NotificationBell must pause when tab is hidden')
assert.match(bellSrc, /visibilitychange/, 'NotificationBell must refresh on visibilitychange')

console.log('ALL 3 TIER-3 PERF & QUOTA CONTRACT TESTS PASSED!')
