#!/usr/bin/env node
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))

const reviewRoute = readFileSync(resolve(root, 'app/api/review/[token]/route.ts'), 'utf8')
assert.match(reviewRoute, /if \(body\.action === 'reply'\)/, 'review route must support owner reply action')
assert.match(reviewRoute, /authorRole: 'owner'/, 'review route must stamp owner replies with authorRole=owner')
assert.match(reviewRoute, /authorRole: 'client'/, 'review route must stamp client comments with authorRole=client')

const weekSrc = readFileSync(resolve(root, 'app/week/page.tsx'), 'utf8')
assert.match(weekSrc, /brand\.shareSlug \|\| brand\.shareId/, 'week page must prefer custom shareSlug across Assistant and Preflight')
assert.match(weekSrc, /onReplyNote=\{async/, 'week page must wire onReplyNote to RightStage')

const profileSrc = readFileSync(resolve(root, 'app/profile/page.tsx'), 'utf8')
assert.match(profileSrc, /saveBrand\(updated\)/, 'profile page must persist updated shareSlug into cached brand')
assert.match(profileSrc, /localStorage\.removeItem\('gr-share-links'\)/, 'profile page must clear stale cached share links on slug change')

const preflightSrc = readFileSync(resolve(root, 'components/Preflight.tsx'), 'utf8')
assert.match(preflightSrc, /Reply to client/, 'Preflight must provide an inline reply composer for the freelancer')

const reviewClientSrc = readFileSync(resolve(root, 'components/ReviewClient.tsx'), 'utf8')
assert.match(reviewClientSrc, /hasSentNote/, 'ReviewClient must hide the name field after the first note')
assert.match(reviewClientSrc, /Replying as/, 'ReviewClient must show compact Replying as indicator with Change toggle')

assert.match(reviewClientSrc, /busyAction === 'comment'/, 'ReviewClient must scope note loading spinner to comment action')
assert.match(reviewClientSrc, /busyAction === 'approve'/, 'ReviewClient must scope Approving label to approve action')

console.log('ALL TWO-WAY NOTES CHAT & SLUG SYNC CONTRACT TESTS PASSED!')
