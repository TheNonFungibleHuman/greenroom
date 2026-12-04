#!/usr/bin/env node
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))

// 1. Custom review slug support
const storeSrc = readFileSync(resolve(root, 'lib/share-store.ts'), 'utf8')
assert.match(storeSrc, /export function validateReviewSlug/, 'share-store must validate custom review slugs')
assert.match(storeSrc, /status: 409/, 'setOrgSlug must return 409 when slug is claimed by another org')
assert.match(storeSrc, /export async function resolveReviewSlug/, 'share-store must resolve custom slugs to canonical shareId')

const reviewRoute = readFileSync(resolve(root, 'app/api/review/[token]/route.ts'), 'utf8')
assert.ok((reviewRoute.match(/resolveReviewSlug(?:Record)?\(rawToken\)/g) ?? []).length >= 2, 'review route GET and POST must resolve custom slugs')

const reviewPage = readFileSync(resolve(root, 'app/r/[token]/page.tsx'), 'utf8')
assert.match(reviewPage, /loadReviewPayload\(rawToken\)/, 'review page must resolve custom slugs via loadReviewPayload')
const reviewLoader = readFileSync(resolve(root, 'lib/review-loader.ts'), 'utf8')
assert.match(reviewLoader, /resolveReviewSlugRecord\(rawToken\)/, 'review loader must resolve custom slugs')

const deleteRoute = readFileSync(resolve(root, 'app/api/auth/delete/route.ts'), 'utf8')
assert.match(deleteRoute, /clearOrgSlug\(orgId\)/, 'account delete must release custom slug')

// 2. Account type switching permanently removed & locked at API + storage layers
assert.equal(existsSync(resolve(root, 'components/AccountTypeSwitch.tsx')), false, 'AccountTypeSwitch component must be deleted')
const profileSrc = readFileSync(resolve(root, 'app/profile/page.tsx'), 'utf8')
assert.doesNotMatch(profileSrc, /AccountTypeSwitch/, 'profile page must not render AccountTypeSwitch')
assert.match(profileSrc, /<ReviewLinkEditor/, 'profile page must render ReviewLinkEditor')

const beginSrc = readFileSync(resolve(root, 'app/api/begin/route.ts'), 'utf8')
assert.match(beginSrc, /status:\s*403/, '/api/begin must reject accountType changes with 403')

const accountsSrc = readFileSync(resolve(root, 'lib/accounts.ts'), 'utf8')
assert.match(accountsSrc, /accountType:\s*existing\?\.accountType \?\? record\.accountType/, 'rememberAccount must never overwrite an existing accountType')

console.log('ALL CUSTOM-SLUG & ACCOUNT-TYPE-LOCK CONTRACT TESTS PASSED!')
