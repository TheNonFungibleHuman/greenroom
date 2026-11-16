import { loadJson, storeJson } from './share-store'

/**
 * That Buffer is refusing this app, and until when.
 *
 * The quota belongs to the app, not to a person, so this is stored once rather than per
 * organisation: when Buffer throttles us, everybody is throttled. It self-expires — the
 * timestamp is only meaningful while it is in the future — so there is no clearing step
 * to forget.
 */
const KEY = 'app/rate-limit.json'

export async function noteRateLimit(retryAt: number) {
  try {
    await storeJson(KEY, { retryAt })
  } catch {
    /* the notice is a courtesy; failing to store it costs nothing */
  }
}

/** The moment Buffer will accept us again, or null when it already would. */
export async function readRateLimit(): Promise<number | null> {
  try {
    const saved = await loadJson<{ retryAt?: number }>(KEY)
    if (!saved?.retryAt) return null
    return saved.retryAt > Date.now() ? saved.retryAt : null
  } catch {
    return null
  }
}
