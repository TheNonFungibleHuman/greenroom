import { BufferError, getAllPosts, getAccount, getChannels, type Channel, type Post } from './buffer'
import { getSession } from './session'
import { seedChannels, seedPosts, type Pillar } from './seed'
import { classifyPillars, heuristicPillar } from './ai'

export type BrandPost = Post & { pillar: Pillar }

export type Brand = {
  mode: 'demo' | 'real'
  accountType: 'personal' | 'client'
  orgId: string
  orgName: string
  channels: Channel[]
  posts: BrandPost[]
  /** True when pillars came from the model, false when the heuristic stood in. */
  classified: boolean
  /** ISO time this data was read, so the UI can be honest about freshness. */
  readAt: string
}

/**
 * A small in-process cache. Vercel may run several instances, so this is a
 * best-effort saving rather than a guarantee — it exists to stop a page refresh
 * from spending three requests on data that did not change in ten seconds.
 */
const cache = new Map<string, { at: number; value: Brand }>()
const TTL = 60_000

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
    const posts = seedPosts()
    return {
      mode: 'demo',
      accountType: session.accountType ?? 'personal',
      orgId: 'seed-org',
      orgName: 'Studio North',
      channels: seedChannels(),
      posts,
      classified: true,
      readAt: new Date().toISOString(),
    }
  }

  const token = session.tokens?.access
  if (!token) {
    throw new BufferError('Greenroom is not connected to Buffer.', 'NOT_CONNECTED')
  }

  const key = cacheKey(['brand', token.slice(-12)])
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < TTL) return hit.value

  const account = await getAccount()
  const org = account.organizations[0]
  if (!org) {
    throw new BufferError('This Buffer account has no organization yet.', 'NO_ORGANIZATION')
  }

  const channels = await getChannels(org.id)
  const raw = await getAllPosts(org.id, 3)

  const pillars = await classifyPillars(raw.map((p) => p.text))
  const posts: BrandPost[] = raw.map((p, i) => ({
    ...p,
    pillar: pillars?.[i] ?? heuristicPillar(p.text),
  }))

  const value: Brand = {
    mode: 'real',
    accountType: session.accountType ?? 'personal',
    orgId: org.id,
    orgName: org.name,
    channels,
    posts,
    classified: pillars !== null,
    readAt: new Date().toISOString(),
  }
  cache.set(key, { at: Date.now(), value })
  return value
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
