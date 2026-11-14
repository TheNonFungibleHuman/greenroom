import { deleteJson, getJson, putJson } from './share-store'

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

const keyFor = (orgId: string) => `accounts/${encodeURIComponent(orgId)}.json`

export async function readAccount(orgId: string): Promise<AccountRecord | null> {
  if (!orgId) return null
  return getJson<AccountRecord>(keyFor(orgId))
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
  await putJson(keyFor(record.orgId), next, 0)
  return next
}

/**
 * Remove the record, so this Buffer account looks like it has never connected.
 *
 * Sign out is the only caller. Without it, signing up again with the same account is
 * treated as a returning account and pushed to sign in, which is confusing the first
 * time somebody wants a clean start.
 */
export async function forgetAccount(orgId: string): Promise<boolean> {
  if (!orgId) return false
  return deleteJson(keyFor(orgId))
}