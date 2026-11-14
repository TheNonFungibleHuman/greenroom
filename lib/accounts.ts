import { deleteJson, getJson, putJson } from './share-store'
import { kvDel, kvEnabled, kvGetJson, kvSetJson } from './kv'
import { r2Delete, r2Enabled, r2Get, r2Put } from './r2'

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
    // Signing in with a different account type should follow the person's latest
    // choice; the first connection date is what proves the account is not new.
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
