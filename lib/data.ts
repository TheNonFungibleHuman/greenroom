import { BufferError, getAllPosts, getAccount, getChannels, getChannelsAndPosts, type Channel, type Post } from './buffer'
import { getSession } from './session'
import { readAccount } from './accounts'
import { seedFor, seedPosts, seedChannels, type AccountBrief, type Pillar } from './seed'
import { classifyPillars, describeAccount, heuristicPillar } from './ai'
import { loadJson, storeJson } from './share-store'
import { noteRateLimit } from './rate-state'

export type BrandPost = Post & { pillar: Pillar }

export type Brand = {
  mode: 'demo' | 'real'
  accountType: 'personal' | 'client'
  orgId: string
  orgName: string
  /** The person who runs the account — the freelancer, not the brand. */
  ownerName: string
  /** What the account is about and who it is for. Feeds every draft. */
  brief: AccountBrief
  channels: Channel[]
  posts: BrandPost[]
  /** True when pillars came from the model, false when the heuristic stood in. */
  classified: boolean
  /** ISO time this data was read, so the UI can be honest about freshness. */
  readAt: string
  /** This account's permanent review link id. Derived, so no store read is needed. */
  shareId?: string | null
  /** Optional custom client-link backhalf (/r/<shareSlug>). */
  shareSlug?: string | null
}

/**
 * When the model cannot read the account, say so rather than inventing a brief.
 * A wrong brief is worse than none: it would steer every post in the wrong
 * direction and look confident while doing it.
 */
const UNREAD_BRIEF: AccountBrief = {
  kind: 'this account',
  audience: 'the audience it already has',
  subjects: ['the subjects of its recent posts'],
  avoids: [],
  summary: 'We could not read what this account is about, so the posts follow voice alone.',
  goal: 'to be read by the people it already reaches, until we can read it properly.',
  source: 'seeded',
}

/**
 * A small in-process cache. Vercel may run several instances, so this is a
 * best-effort saving rather than a guarantee — it exists to stop a page refresh
 * from spending three requests on data that did not change in ten seconds.
 */
const cache = new Map<string, { at: number; value: Brand }>()
const TTL = 10 * 60_000

/** Organization id per access token. Buffer tells us once; asking every refresh costs a request. */
const orgByToken = new Map<string, { id: string; name: string }>()

/**
 * How long a stored account read is served before Buffer is asked again.
 *
 * The in-process cache above dies with the instance, which on Vercel means almost every
 * request. That made a full read — account, channels, two pages of posts — the price of a
 * page load, and a 500-a-day quota is roughly 160 page loads. The stored copy is what
 * actually protects the quota; fifteen minutes is short enough that a new post shows up in
 * the history almost immediately, and writes bust it outright.
 */
const BRAND_TTL = Number(process.env.BRAND_TTL_MS ?? 30 * 60_000)

type StoredBrand = { savedAt: number; brand: Brand }

// The version is part of the key. A stored brand is a snapshot of a shape; when that
// shape gains a field, an old copy would keep serving the old value until it expired.
const brandStoreKey = (orgId: string, accountType: string) =>
  `brands/${encodeURIComponent(orgId)}-${accountType}.json`

/**
 * Drop the stored read for this account, so the next load re-reads Buffer.
 *
 * Called after anything that changes what Buffer holds. Without it the week would keep
 * showing a history that predates the post it just scheduled.
 */
export async function invalidateBrand(orgId: string, accountType: string) {
  // The in-process copy first. Marking only the stored copy stale left the instance that
  // performed the write serving its own old read for up to ten more minutes, which is
  // exactly the window in which a person looks for the post they just scheduled.
  for (const [k, v] of cache) {
    if (v.value.orgId === orgId) cache.delete(k)
  }
  try {
    const key = brandStoreKey(orgId, accountType)
    // Keep the payload, drop its freshness. Discarding it meant the next read had to
    // succeed: if Buffer was rate limited at that moment there was nothing left to serve
    // and the workspace showed an error instead of the account it already knew.
    const previous = await loadJson<StoredBrand>(key).catch(() => null)
    await storeJson(key, { savedAt: 0, ...(previous?.brand ? { brand: previous.brand } : {}) })
  } catch {
    /* the copy expires on its own */
  }
}

/**
 * Patch the cached Brand snapshot in place after a write (preserving freshness)
 * so scheduling a post does not force a full Buffer re-fetch + AI classification
 * on the very next page load.
 */
export async function patchBrandPosts(
  orgId: string,
  accountType: string,
  added: Post[],
): Promise<void> {
  if (!orgId || added.length === 0) return
  const decorated: BrandPost[] = added.map((post) => ({
    ...post,
    pillar: heuristicPillar(post.text),
  }))
  const mergePosts = (existing: BrandPost[]) => {
    const seen = new Set(decorated.map((d) => d.id))
    return [...decorated, ...existing.filter((p) => !seen.has(p.id))]
  }

  for (const [k, v] of cache) {
    if (v.value.orgId === orgId) {
      cache.set(k, {
        at: v.at,
        value: { ...v.value, posts: mergePosts(v.value.posts) },
      })
    }
  }

  try {
    const key = brandStoreKey(orgId, accountType)
    const previous = await loadJson<StoredBrand>(key).catch(() => null)
    if (previous?.brand) {
      await storeJson(key, {
        savedAt: previous.savedAt || Date.now(),
        brand: { ...previous.brand, posts: mergePosts(previous.brand.posts) },
      })
    }
  } catch {
    /* best effort — cache expires naturally */
  }
}

function cacheKey(parts: Array<string | undefined>) {
  return parts.filter(Boolean).join(':')
}

/**
 * Reads everything the product needs, from whichever door was opened.
 *
 * Demo never touches the network. Real reads the account, the channels and the
 * post history, then classifies pillars in one batched call. If classification
 * fails the heuristic stands in and `classified` says so, because a pillar screen
 * that silently guesses is worse than one that admits it.
 */
export async function loadBrand(): Promise<Brand> {
  const session = await getSession()

  if (session.mode === 'demo') {
    const accountType = session.accountType ?? 'personal'
    const seed = seedFor(accountType)
    return {
      mode: 'demo',
      accountType,
      orgId: 'seed-org',
      orgName: seed.orgName,
      ownerName: seed.ownerName,
      brief: seed.brief,
      channels: seedChannels(accountType),
      posts: seedPosts(accountType),
      classified: true,
      readAt: new Date().toISOString(),
    }
  }

  const token = session.tokens?.access
  if (!token) {
    throw new BufferError('Greenroom is not connected to Buffer.', 'NOT_CONNECTED')
  }

  // The account type is part of the key. It is a choice the person makes, not a property
  // of the token, so a brand cached as a client account must not be served to the same
  // token after they switch to personal — the UI keys its client-only surfaces off it.
  /**
   * What this account is — asked, never assumed.
   *
   * A session that lost the field used to read as *personal*, so a client account that
   * signed in on a session without the type silently became a personal one: the bell
   * vanished, the share button vanished, and nothing said why. The record is the source
   * of truth, so ask it before falling back.
   */
  const type: 'personal' | 'client' =
    session.accountType ??
    (session.orgId ? ((await readAccount(session.orgId).catch(() => null))?.accountType ?? 'personal') : 'personal')

  // The account type is part of the key. It is a choice the person makes, not a property
  // of the token, so a brand cached as a client account must not be served to the same
  // token after they switch to personal — the UI keys its client-only surfaces off it.
  const key = cacheKey(['brand', token.slice(-12), type])
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < TTL) return hit.value
  const scope = token.slice(-12)

  // Who owns this token. A sign-in records the organisation on the session, so most
  // requests already know and spend nothing here; the rest cost one request, remembered.
  let org = orgByToken.get(scope)
  if (!org && session.orgId) org = { id: session.orgId, name: session.orgName ?? '' }
  if (!org) {
    const account = await getAccount()
    const found = account.organizations[0]
    if (!found) {
      throw new BufferError('This Buffer account has no organization yet.', 'NO_ORGANIZATION')
    }
    org = { id: found.id, name: found.name }
  }
  orgByToken.set(scope, org)

  // The session knows the id but not always the name — it is set at sign-in from what
  // Buffer said then. Without this the stored copy was written with an empty name, and
  // every screen that prints the organisation showed nothing.
  if (!org.name) {
    try {
      const account = await getAccount()
      const named = account.organizations.find((o) => o.id === org!.id)
      if (named?.name) org = { id: org.id, name: named.name }
    } catch {
      /* the id is still enough to read the account */
    }
  }

  const orgId = org.id
  const storeKey = brandStoreKey(orgId, type)
  let stored = await loadJson<StoredBrand>(storeKey).catch(() => null)

  // Personal and client are two lenses on one Buffer account: same channels, same posts,
  // same brief. Only the choice differs. So a switch does not need a fresh read of the
  // history — and when the quota is out, a switch that insisted on one failed outright.
  if (!stored) {
    const other = type === 'client' ? 'personal' : 'client'
    const alt = await loadJson<StoredBrand>(brandStoreKey(orgId, other)).catch(() => null)
    if (alt?.savedAt && Date.now() - alt.savedAt < BRAND_TTL) stored = alt
  }

  // A fresh stored read costs nothing and answers the whole page. The owner name is
  // recomputed rather than trusted: it is derived from data that is already here, and a
  // copy stored before the derivation existed would otherwise keep the old answer until
  // it expired.
  if (stored?.savedAt && Date.now() - stored.savedAt < BRAND_TTL) {
    const named = {
      ...stored.brand,
      // Whatever lens asked for it, answer in that lens.
      accountType: type,
      ownerName: displayOwner(stored.brand.orgName, stored.brand.channels),
    }
    cache.set(key, { at: Date.now(), value: named })
    return named
  }

  try {
    // One request instead of three: channels and the first page of posts come back
    // together. Extra pages are fetched only when the first one says there are more.
    let channels: Channel[]
    const raw: Post[] = []

    try {
      const first = await getChannelsAndPosts(orgId)
      channels = first.channels
      raw.push(...first.posts.edges.map((e) => e.node))
      // The history is not read past the first page. The brief and the pillars are
      // derived from the last hundred posts; every extra page was a request out of a
      // 525-a-day budget spent on text nothing displays.
    } catch (err) {
      // The combined query is the fast path, not the only path. If Buffer ever rejects
      // it, fall back to the two calls that were known to work rather than blanking the
      // workspace — and rethrow a real connection problem so it is not hidden.
      if (err instanceof BufferError && err.code !== 'GRAPHQL_ERROR') throw err
      channels = await getChannels(orgId)
      raw.length = 0
      raw.push(...(await getAllPosts(orgId, 1)))
    }

    // Two reads of the same history: what it is about, and how it sounds.
    const [pillars, brief] = await Promise.all([
      classifyPillars(raw.map((p) => p.text)),
      describeAccount(raw.map((p) => p.text)),
    ])

    const posts: BrandPost[] = raw.map((p, i) => ({
      ...p,
      pillar: pillars?.[i] ?? heuristicPillar(p.text),
    }))

    const value: Brand = {
      mode: 'real',
      accountType: type,
      orgId: org.id,
      orgName: org.name,
      // The person running the account is not the brand. Buffer tells us the org; the
      // sharer's own name is filled in from the channel members when we have it.
      ownerName: displayOwner(org.name, channels),
      brief: brief ?? UNREAD_BRIEF,
      channels,
      posts,
      classified: pillars !== null,
      readAt: new Date().toISOString(),
    }
    cache.set(key, { at: Date.now(), value })
    // Buffer answered, so the app-wide rate-limit notice is out of date whatever the
    // stored deadline says. Clearing it here means recovery is visible immediately
    // instead of the sign-in page warning for hours after the quota came back.
    void noteRateLimit(0)
    // Keep the copy that makes the next page load free.
    storeJson(storeKey, { savedAt: Date.now(), brand: value } satisfies StoredBrand).catch(() => {
      /* a store that refuses only costs the optimisation */
    })
    return value
  } catch (err) {
    // A throttled Buffer should not blank the workspace. If this account has been
    // read before, the last known week is far more useful than an error screen, and
    // it costs zero API calls to serve. Writes still fail loudly.
    if (stored?.brand) return stored.brand
    if (hit) return hit.value
    throw err
  }
}

export function channelMap(channels: Channel[]) {
  return new Map(channels.map((c) => [c.id, c]))
}

/** Posts per channel, in the order the channels were returned. */
export function countsByChannel(brand: Brand) {
  return brand.channels.map((c) => ({
    channel: c,
    count: brand.posts.filter((p) => p.channelId === c.id).length,
  }))
}

/**
 * What to call the person, not what Buffer calls the organisation.
 *
 * Buffer's default organisation name is literally "My Organization", which reads like a
 * placeholder on a screen a client will see. Prefer the organisation's own name; when it
 * is the default, a channel named like a person is the best evidence of who this is.
 */
function displayOwner(orgName: string, channels: Channel[]): string {
  const name = (orgName ?? '').trim()
  const isDefault = !name || /^my organi[sz]ation$/i.test(name) || /^personal$/i.test(name)
  if (!isDefault) return name
  const person = channels
    .map((c) => (c.name ?? '').trim())
    .find((n) => /^[A-Z][\p{L}'-]+ [A-Z][\p{L}'-]+$/u.test(n))
  return person ?? name ?? ''
}

/**
 * Just who this token belongs to.
 *
 * The auth callback only needs the organisation, to decide whether this is a returning
 * account. It used to call `loadBrand()`, which also reads channels, the whole post
 * history and runs a model classification — so any one of those failing sent a
 * returning person back through setup as if they had never been here. One light query
 * answers the only question being asked, and costs one request instead of four.
 */
export async function readOrg(): Promise<{ orgId: string; orgName: string } | null> {
  const session = await getSession()
  const token = session.tokens?.access
  if (!token) return null

  const scope = token.slice(-12)
  const hit = orgByToken.get(scope)
  if (hit) return { orgId: hit.id, orgName: hit.name }

  try {
    const account = await getAccount()
    const found = account.organizations[0]
    if (!found) return null
    orgByToken.set(scope, { id: found.id, name: found.name })
    return { orgId: found.id, orgName: found.name }
  } catch {
    return null
  }
}
