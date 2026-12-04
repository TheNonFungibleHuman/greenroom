#!/usr/bin/env node
/**
 * Contract tests for review/brand latency optimizations:
 * 1) /r/[token] SSR hydrates ReviewClient via initialData (zero client mount waterfall)
 * 2) lib/review-loader.ts parallelizes R2 reads with Promise.all and calls readApprovals once
 * 3) /api/brand reads org slug in parallel with loadBrand()
 * 4) /week gates /api/review polling on brand and avoids double-fetch when restoring shareId
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))

const pageSrc = readFileSync(resolve(root, 'app/r/[token]/page.tsx'), 'utf8')
assert.match(pageSrc, /loadReviewPayload\(rawToken\)/, 'SSR page must load review payload on server')
assert.match(pageSrc, /<ReviewClient token=\{loaded\.token\} initialData=\{loaded\.data\} \/>/, 'SSR page must pass initialData to ReviewClient')

const rcSrc = readFileSync(resolve(root, 'components/ReviewClient.tsx'), 'utf8')
assert.match(rcSrc, /initialData\?: Data/, 'ReviewClient must accept optional initialData')
assert.match(rcSrc, /if \(hydratedRef\.current\)/, 'ReviewClient must skip initial mount fetch when hydrated from SSR')

const loaderSrc = readFileSync(resolve(root, 'lib/review-loader.ts'), 'utf8')
assert.match(loaderSrc, /Promise\.all\(\[\s*resolveReviewSlugRecord/, 'Wave 1 must parallelize slug + direct org share lookup')
assert.match(loaderSrc, /Promise\.all\(\[\s*isShareId\(token\) \? readApprovals/, 'Wave 2 must parallelize approvals, notes, and session')
assert.equal((loaderSrc.match(/readApprovals\(/g) ?? []).length, 1, 'readApprovals must only be called once per load')

const brandRouteSrc = readFileSync(resolve(root, 'app/api/brand/route.ts'), 'utf8')
assert.match(brandRouteSrc, /Promise\.all\(\[\s*loadBrand\(\)/, '/api/brand must parallelize loadBrand and readOrgSlug')

const weekSrc = readFileSync(resolve(root, 'app/week/page.tsx'), 'utf8')
assert.match(weekSrc, /if \(!brand\) return[\s\S]*if \(!shareId\) \{\s*setShareId\(id\)\s*return\s*\}/, '/week must gate review polling on brand and avoid mount double-fetch')

const vercelCfg = JSON.parse(readFileSync(resolve(root, 'vercel.json'), 'utf8'))
assert.deepEqual(vercelCfg.regions, ['fra1'], 'vercel.json must co-locate functions in fra1 to match WEUR R2 buckets')
assert.match(loaderSrc, /const payloadCache = new Map/, 'review-loader must cache public review payloads in-process')
assert.match(loaderSrc, /export function invalidateReviewCache/, 'review-loader must invalidate payload cache on writes')

const homeSrc = readFileSync(resolve(root, 'app/page.tsx'), 'utf8')
assert.doesNotMatch(homeSrc, /force-dynamic/, 'landing page / must remain static for edge caching')

console.log('ALL 7 PERF WATERFALL & EDGE CACHING CONTRACT TESTS PASSED!')
