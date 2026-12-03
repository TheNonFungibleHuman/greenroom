import { kvDel, kvEnabled, kvGetJson, kvSetJson } from './kv'
import { r2Delete, r2Get, r2PrivateBucketIsolated, r2Put } from './r2'
import { decryptPayload, encryptPayload, type SessionTokens } from './session'

/**
 * Encrypted server-side storage for per-organisation Buffer OAuth tokens.
 *
 * Security invariant: tokens are NEVER written into a public R2 bucket or public
 * Vercel Blob store. They are persisted only when either Upstash KV or an isolated
 * `R2_PRIVATE_BUCKET` (distinct from the public media bucket) is configured, and
 * always AES-256-GCM encrypted with `SESSION_SECRET` before leaving the process.
 */
type StoredTokenEnvelope = { v: 1; blob: string; updatedAt: string }

const r2Key = (orgId: string) => `tokens/${encodeURIComponent(orgId)}.json`
const kvKey = (orgId: string) => `tokens:${orgId}`

export function privateTokenStoreEnabled(): boolean {
  return r2PrivateBucketIsolated() || kvEnabled()
}

export async function saveOrgTokens(orgId: string, tokens: SessionTokens): Promise<boolean> {
  if (!orgId || !tokens?.access || !privateTokenStoreEnabled()) return false
  const env: StoredTokenEnvelope = {
    v: 1,
    blob: encryptPayload(tokens),
    updatedAt: new Date().toISOString(),
  }
  if (r2PrivateBucketIsolated()) return r2Put(r2Key(orgId), JSON.stringify(env))
  if (kvEnabled()) return kvSetJson(kvKey(orgId), env)
  return false
}

export async function loadOrgTokens(orgId: string): Promise<SessionTokens | null> {
  if (!orgId || !privateTokenStoreEnabled()) return null
  let env: StoredTokenEnvelope | null = null
  if (r2PrivateBucketIsolated()) {
    const raw = await r2Get(r2Key(orgId))
    if (raw) {
      try {
        env = JSON.parse(raw) as StoredTokenEnvelope
      } catch {
        env = null
      }
    }
  } else if (kvEnabled()) {
    env = await kvGetJson<StoredTokenEnvelope>(kvKey(orgId))
  }
  if (!env?.blob) return null
  return decryptPayload<SessionTokens>(env.blob)
}

export async function deleteOrgTokens(orgId: string): Promise<boolean> {
  if (!orgId || !privateTokenStoreEnabled()) return false
  let ok = false
  if (r2PrivateBucketIsolated()) ok = (await r2Delete(r2Key(orgId))) || ok
  if (kvEnabled()) ok = (await kvDel(kvKey(orgId))) || ok
  return ok
}
