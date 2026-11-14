/**
 * A key-value store over HTTP, so the app is not tied to one provider.
 *
 * Everything Greenroom persists is small JSON: a shared week, the notes on it, and a
 * record of which accounts have connected. That is a key-value problem, not a database
 * problem, so any Redis-compatible REST endpoint will do.
 *
 * Upstash is the default because its REST API needs two values and no SDK: a URL and a
 * token. The free tier is 10,000 commands a day, which is far more than a demo or a
 * freelancer's week needs. Set both variables and the app uses it. Leave them unset and
 * nothing here runs.
 */
const URL_BASE = process.env.UPSTASH_REDIS_REST_URL
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN

export function kvEnabled(): boolean {
  return Boolean(URL_BASE && TOKEN)
}

/** Send one Redis command as an array, which is Upstash's REST convention. */
async function cmd<T>(args: (string | number)[]): Promise<T | null> {
  if (!kvEnabled()) return null
  try {
    const res = await fetch(URL_BASE!, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${TOKEN}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify(args),
      cache: 'no-store',
    })
    if (!res.ok) return null
    const body = (await res.json()) as { result?: T; error?: string }
    if (body.error) return null
    return body.result ?? null
  } catch {
    return null
  }
}

export async function kvSet(key: string, value: string): Promise<boolean> {
  const out = await cmd<string>(['SET', key, value])
  return out === 'OK'
}

export async function kvGet(key: string): Promise<string | null> {
  const out = await cmd<string>(['GET', key])
  return typeof out === 'string' ? out : null
}

export async function kvDel(key: string): Promise<boolean> {
  const out = await cmd<number>(['DEL', key])
  return typeof out === 'number'
}

/** One JSON document per field, so two notes written at once cannot overwrite each other. */
export async function kvHSet(key: string, field: string, value: string): Promise<boolean> {
  const out = await cmd<number>(['HSET', key, field, value])
  return typeof out === 'number'
}

export async function kvHGetAll(key: string): Promise<Record<string, string>> {
  const out = await cmd<string[]>(['HGETALL', key])
  if (!Array.isArray(out)) return {}
  const map: Record<string, string> = {}
  for (let i = 0; i + 1 < out.length; i += 2) map[out[i]] = out[i + 1]
  return map
}

/** JSON helpers, so callers never deal with strings. */
export async function kvSetJson(key: string, value: unknown): Promise<boolean> {
  return kvSet(key, JSON.stringify(value))
}

export async function kvGetJson<T>(key: string): Promise<T | null> {
  const raw = await kvGet(key)
  if (!raw) return null
  try {
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}
