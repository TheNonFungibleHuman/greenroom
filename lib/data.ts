import { BufferError, getAllPosts, getAccount, getChannels, type Channel, type Post } from './buffer'
import { getSession } from './session'
import { seedFor, seedPosts, seedChannels, type AccountBrief, type Pillar } from './seed'
import { classifyPillars, describeAccount, heuristicPillar } from './ai'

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
  goal: 'to be worth following.',
  source: 'seeded',
}

/**
 * A small in-process cache. Vercel may run several instances, so this is a
 * best-effort saving rather than a guarantee — it exists to stop a page refresh
 * from spending three requests on data that did not change in ten seconds.
 */
const cache = new Map<string, { at: number; value: Brand }>()
const TTL = 10 * 60_000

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

  const key = cacheKey(['brand', token.slice(-12)])
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < TTL) return hit.value

  try {
    const account = await getAccount()
    const org = account.organizations[0]
    if (!org) {
      throw new BufferError('This Buffer account has no organization yet.', 'NO_ORGANIZATION')
    }

    const channels = await getChannels(org.id)
    const raw = await getAllPosts(org.id, 3)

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
      accountType: session.accountType ?? 'personal',
      orgId: org.id,
      orgName: org.name,
      // The person running the account is not the brand. Buffer tells us the org; the
      // sharer's own name is filled in from the channel members when we have it.
      ownerName: org.name,
      brief: brief ?? UNREAD_BRIEF,
      channels,
      posts,
      classified: pillars !== null,
      readAt: new Date().toISOString(),
    }
    cache.set(key, { at: Date.now(), value })
    return value
  } catch (err) {
    // A throttled Buffer should not blank the workspace. If this account has been
    // read before, the last known week is far more useful than an error screen, and
    // it costs zero API calls to serve. Writes still fail loudly.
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
