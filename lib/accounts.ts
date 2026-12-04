import { deleteJson, getJson, putJson } from './share-store'
import { kvDel, kvEnabled, kvGetJson, kvSetJson } from './kv'
import { r2Delete, r2Enabled, r2Get, r2GetStrict, r2Put } from './r2'

/**
 * Who has connected a Buffer account before.
 *
 * Sign up and sign in are the same action here, because Buffer is the identity
 * provider: there is no password of ours to check. What differs is what we already
 * know. A returning account has an account type on file, so sign in can restore it
 * instead of asking again, and somebody who already has an account is sent to sign in
 * rather than through sign up twice.
 *
 * The key is the Buffer organisation id, which we only learn after the token exchange.
 * That is why the check happens on the way back from Buffer rather than before the
 * redirect: until they authorise, we genuinely do not know who they are.
 */
export type AccountRecord = {
  orgId: string
  orgName: string
  accountType: 'personal' | 'client'
  firstConnectedAt: string
  lastSeenAt: string
}

const blobKey = (orgId: string) => `accounts/${encodeURIComponent(orgId)}.json`
const r2Key = (orgId: string) => `accounts/${encodeURIComponent(orgId)}.json`
const kvKey = (orgId: string) => `accounts:${orgId}`

export type AccountLookup =
  | { state: 'found'; record: AccountRecord }
  | { state: 'missing' }
  | { state: 'unavailable' }

/**
 * Read the record, and say whether "nothing" means "no account" or "could not ask".
 *
 * Sign in needs that difference: it decides whether to create a record. Treating a
 * dropped request as "never been here" is how a returning account gets filed under
 * whatever was clicked on the way in.
 */
export async function lookupAccount(orgId: string): Promise<AccountLookup> {
  if (!orgId) return { state: 'missing' }

  let failed = false

  if (r2Enabled()) {
    try {
      const raw = await r2GetStrict(r2Key(orgId))
      if (raw) return { state: 'found', record: JSON.parse(raw) as AccountRecord }
    } catch {
      failed = true
    }
  }

  if (kvEnabled()) {
    try {
      const hit = await kvGetJson<AccountRecord>(kvKey(orgId))
      if (hit) return { state: 'found', record: hit }
    } catch {
      failed = true
    }
  }

  try {
    const blob = await getJson<AccountRecord>(blobKey(orgId))
    if (blob) return { state: 'found', record: blob }
  } catch {
    failed = true
  }

  return failed ? { state: 'unavailable' } : { state: 'missing' }
}

export async function readAccount(orgId: string): Promise<AccountRecord | null> {
  if (!orgId) return null

  if (r2Enabled()) {
    const raw = await r2Get(r2Key(orgId))
    if (raw) {
      try {
        return JSON.parse(raw) as AccountRecord
      } catch {
        /* fall through */
      }
    }
  }

  if (kvEnabled()) {
    const hit = await kvGetJson<AccountRecord>(kvKey(orgId))
    if (hit) return hit
  }

  return getJson<AccountRecord>(blobKey(orgId))
}

export async function rememberAccount(record: Omit<AccountRecord, 'firstConnectedAt' | 'lastSeenAt'>) {
  const existing = await readAccount(record.orgId)
  const now = new Date().toISOString()
  const next: AccountRecord = {
    ...record,
    // Account type is immutable once recorded so an existing client or personal
    // account can never be silently flipped on a later request.
    accountType: existing?.accountType ?? record.accountType,
    firstConnectedAt: existing?.firstConnectedAt ?? now,
    lastSeenAt: now,
  }

  if (r2Enabled()) {
    await r2Put(r2Key(record.orgId), JSON.stringify(next))
  } else if (kvEnabled()) {
    await kvSetJson(kvKey(record.orgId), next)
  } else {
    await putJson(blobKey(record.orgId), next, 0)
  }

  return next
}

/**
 * Remove the record, so this Buffer account looks like it has never connected.
 *
 * Only "delete account" calls this. Sign out deliberately keeps the record, so signing
 * back in is recognised as a returning account rather than a stranger.
 */
export async function forgetAccount(orgId: string): Promise<boolean> {
  if (!orgId) return false

  if (r2Enabled()) {
    const done = await r2Delete(r2Key(orgId))
    if (done) return true
  }
  if (kvEnabled()) {
    const done = await kvDel(kvKey(orgId))
    if (done) return true
  }

  return deleteJson(blobKey(orgId))
}
