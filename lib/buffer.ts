import { getSession, patchSession, type SessionTokens } from './session'
import { noteRateLimit } from './rate-state'
import { loadOrgTokens, saveOrgTokens } from './token-store'

const ENDPOINT = 'https://api.buffer.com'

/**
 * One in-flight refresh per user/organisation key (never a single process-wide global).
 *
 * Refresh tokens are single-use and rotating: concurrent requests for the SAME user
 * share one promise and receive the fresh `SessionTokens` directly (instead of re-reading
 * their stale incoming request cookie), while different users never collide on each
 * other's refresh lock.
 */
const refreshingByKey = new Map<string, Promise<SessionTokens | null>>()

export async function refreshAccessToken(opts?: { orgId?: string }): Promise<boolean> {
  const fresh = await refreshTokens(opts)
  return Boolean(fresh?.access)
}

async function refreshTokens(opts?: { orgId?: string }): Promise<SessionTokens | null> {
  const session = opts?.orgId ? null : await getSession().catch(() => null)
  const orgId = opts?.orgId ?? session?.orgId
  const current = (orgId ? await loadOrgTokens(orgId) : null) ?? session?.tokens
  const refresh = current?.refresh
  if (!refresh) return null

  const lockKey = orgId ? `org:${orgId}` : `rt:${refresh.slice(0, 16)}`
  const inflight = refreshingByKey.get(lockKey)
  if (inflight) return inflight

  const run = doRefresh(refresh, orgId, !opts?.orgId).finally(() => {
    refreshingByKey.delete(lockKey)
  })
  refreshingByKey.set(lockKey, run)
  return run
}

async function doRefresh(
  refresh: string,
  orgId: string | undefined,
  updateCookie: boolean,
): Promise<SessionTokens | null> {
  const clientId = process.env.BUFFER_CLIENT_ID
  const clientSecret = process.env.BUFFER_CLIENT_SECRET
  if (!refresh || !clientId || !clientSecret) return null

  try {
    const res = await fetch('https://auth.buffer.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: 'refresh_token',
        refresh_token: refresh,
      }),
      cache: 'no-store',
    })
    const tokens = (await res.json()) as {
      access_token?: string
      refresh_token?: string
      expires_in?: number
    }
    if (!res.ok || !tokens.access_token) return null

    const nextTokens: SessionTokens = {
      access: tokens.access_token,
      refresh: tokens.refresh_token ?? refresh,
      expiresAt: Date.now() + (tokens.expires_in ?? 3600) * 1000 - 60_000,
    }

    // Persist server-side first so Server Components (which cannot mutate cookies)
    // and headless client review calls never lose a rotated single-use refresh token.
    const savedServer = orgId ? await saveOrgTokens(orgId, nextTokens) : false
    if (updateCookie) {
      try {
        await patchSession({ tokens: nextTokens })
      } catch {
        // Inside a React Server Component, Next.js forbids mutating cookies.
        // If we persisted the rotated token in the private server store, succeed;
        // otherwise return the fresh access token for this render while letting the
        // client's POST /api/auth/refresh update the cookie.
        if (!savedServer) return nextTokens
      }
    }
    return nextTokens
  } catch {
    return null
  }
}

export class BufferError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly status?: number,
    /** When the caller may try again, in epoch ms. Only set for rate limits. */
    readonly retryAt?: number,
  ) {
    super(message)
    this.name = 'BufferError'
  }
}

export type RateWindow = { policy: string; remaining: number; resetSeconds: number }

export type GqlResult<T> = { data: T; rate: RateWindow[] }

/**
 * Buffer returns repeated `RateLimit` headers, one per window. `fetch` joins them
 * into a single comma-separated string, so they are split on the quote boundary
 * rather than on a comma that may appear inside a policy name.
 */
function readRate(headers: Headers): RateWindow[] {
  const raw = headers.get('ratelimit')
  if (!raw) return []
  return raw
    .split(/,\s*(?=")/)
    .map((part) => {
      const policy = /"([^"]+)"/.exec(part)?.[1]
      const remaining = /r=(\d+)/.exec(part)?.[1]
      const resetSeconds = /t=(\d+)/.exec(part)?.[1]
      if (!policy || remaining === undefined) return null
      return {
        policy,
        remaining: Number(remaining),
        resetSeconds: Number(resetSeconds ?? 0),
      }
    })
    .filter((v): v is RateWindow => v !== null)
}

/**
 * One endpoint, always a POST, always a Bearer token. GraphQL answers 200 even for
 * failures, so `errors` is checked before `data` — reading `data` first is how a
 * failed mutation gets mistaken for a successful one.
 */
export async function gql<T>(
  query: string,
  variables: Record<string, unknown> = {},
  opts?: { orgId?: string },
): Promise<GqlResult<T>> {
  const session = opts?.orgId ? null : await getSession().catch(() => null)
  const resolvedOrgId = opts?.orgId ?? session?.orgId
  let tokens: SessionTokens | undefined =
    (resolvedOrgId ? (await loadOrgTokens(resolvedOrgId)) ?? undefined : undefined) ?? session?.tokens

  if (!tokens?.access) {
    throw new BufferError('Greenroom is not connected to Buffer.', 'NOT_CONNECTED')
  }
  if (Date.now() >= tokens.expiresAt) {
    const fresh = await refreshTokens(opts?.orgId ? { orgId: opts.orgId } : undefined)
    if (!fresh?.access) {
      throw new BufferError(
        'The Buffer connection expired. Sign in again to reconnect.',
        'TOKEN_EXPIRED',
      )
    }
    tokens = fresh
  }

  let res: Response
  for (let attempt = 0; ; attempt++) {
    try {
      res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${tokens.access}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query, variables }),
        cache: 'no-store',
      })
    } catch {
      throw new BufferError('Could not reach Buffer. Check the connection and try again.', 'NETWORK')
    }

    if (res.status === 401 && attempt === 0) {
      const fresh = await refreshTokens(opts?.orgId ? { orgId: opts.orgId } : undefined)
      if (!fresh?.access) {
        throw new BufferError(
          'The Buffer connection expired. Sign in again to reconnect.',
          'TOKEN_EXPIRED',
          401,
        )
      }
      tokens = fresh
      continue
    }
    break
  }

  const rate = readRate(res.headers)

  if (res.status === 429) {
    const retry = Number(res.headers.get('retry-after') ?? 0)
    // Carry the deadline rather than a formatted time. The screen shows a countdown, and
    // "17:08" written once is stale a minute later.
    const retryAt = retry > 0 ? Date.now() + retry * 1000 : undefined
    // The window is fifteen minutes, so a wait longer than that is not a window at all.
    const long = retry > 900
    // Record it app-wide, so the sign-in and sign-up screens can warn people before they
    // spend a trip through Buffer's authorise page for nothing.
    if (retryAt) await noteRateLimit(retryAt)
    throw new BufferError(
      long
        ? "Buffer has stopped answering this app for now."
        : 'Buffer is rate limiting this app.',
      'RATE_LIMIT_EXCEEDED',
      429,
      retryAt,
    )
  }

  let body: { data?: T; errors?: Array<{ message: string; extensions?: { code?: string } }> }
  try {
    body = await res.json()
  } catch {
    throw new BufferError('Buffer returned a response Greenroom could not read.', 'BAD_RESPONSE', res.status)
  }

  if (body.errors?.length) {
    const first = body.errors[0]
    const code = first.extensions?.code ?? 'UNEXPECTED'
    if (code === 'UNAUTHORIZED') {
      throw new BufferError('Buffer rejected the connection. Reconnect to continue.', 'UNAUTHORIZED', 401)
    }
    throw new BufferError(first.message, code, res.status)
  }

  if (!body.data) {
    throw new BufferError('Buffer returned no data.', 'EMPTY', res.status)
  }

  return { data: body.data, rate }
}

/* ---------- reads ---------- */

export type Organization = { id: string; name: string }

export async function getAccount() {
  const { data } = await gql<{
    account: { id: string; email: string; timezone: string; organizations: Organization[] }
  }>(`query Account {
    account { id email timezone organizations { id name } }
  }`)
  return data.account
}

export type ScheduleDay = { day: string; paused: boolean; times: string[] }

export type Channel = {
  id: string
  name: string
  service: string
  descriptor: string
  isQueuePaused: boolean
  timezone: string
  postingSchedule: ScheduleDay[]
}

export async function getChannels(orgId: string) {
  const { data } = await gql<{ channels: Channel[] }>(
    `query Channels($orgId: OrganizationId!) {
      channels(input: { organizationId: $orgId }) {
        id
        name
        service
        descriptor
        isQueuePaused
        timezone
        postingSchedule { day paused times }
      }
    }`,
    { orgId },
  )
  return data.channels
}

export type PostStatus = 'scheduled' | 'sent' | 'error' | 'draft'

export type Post = {
  id: string
  text: string
  status: string
  dueAt: string | null
  channelId: string
  createdAt: string
}

/** The page shape on its own, so a combined query can name it. */
export type PostsPageInner = {
  edges: Array<{ node: Post }>
  pageInfo: { hasNextPage: boolean; endCursor: string | null }
}

type PostsPage = {
  posts: {
    edges: Array<{ node: Post }>
    pageInfo: { hasNextPage: boolean; endCursor: string | null }
  }
}

/**
 * Reads one page of posts. Page size is capped at 100 by the API, and every field
 * selected is resolved once per item, so the selection stays narrow on purpose.
 */
export async function getPosts(
  orgId: string,
  opts: { first?: number; after?: string | null; status?: PostStatus[] } = {},
) {
  const filter = opts.status?.length ? `filter: { status: [${opts.status.join(', ')}] }, ` : ''
  const { data } = await gql<PostsPage>(
    `query Posts($orgId: OrganizationId!, $first: Int!, $after: String) {
      posts(first: $first, after: $after, input: { organizationId: $orgId, ${filter}sort: { field: dueAt, direction: desc } }) {
        edges { node { id text status dueAt channelId createdAt } }
        pageInfo { hasNextPage endCursor }
      }
    }`,
    { orgId, first: opts.first ?? 100, after: opts.after ?? null },
  )
  return data.posts
}

/**
 * Channels and the first page of posts in ONE request.
 *
 * Buffer's efficiency guide is explicit: top-level fields resolve independently, so
 * asking for both in a single query costs one request instead of two. Extra pages are
 * fetched separately and only when the first page says there are more, which for most
 * accounts is never.
 */
export async function getChannelsAndPosts(orgId: string, first = 100) {
  const { data } = await gql<{ channels: Channel[]; posts: PostsPageInner }>(
    `query Bootstrap($orgId: OrganizationId!, $first: Int!) {
      channels(input: { organizationId: $orgId }) {
        id
        name
        service
        descriptor
        isQueuePaused
        timezone
        postingSchedule { day paused times }
      }
      posts(first: $first, input: { organizationId: $orgId, sort: { field: dueAt, direction: desc } }) {
        edges { node { id text status dueAt channelId createdAt } }
        pageInfo { hasNextPage endCursor }
      }
    }`,
    { orgId, first },
  )
  return { channels: data.channels, posts: data.posts }
}

/** Walks every page, with a hard ceiling so a bad cursor cannot spin forever. */
export async function getAllPosts(orgId: string, maxPages = 3) {
  const out: Post[] = []
  let after: string | null = null
  for (let page = 0; page < maxPages; page++) {
    const res = await getPosts(orgId, { after, first: 100 })
    out.push(...res.edges.map((e) => e.node))
    if (!res.pageInfo.hasNextPage) break
    after = res.pageInfo.endCursor
  }
  return out
}

export type DailyLimit = { channelId: string; isAtLimit: boolean; scheduled: number }

export async function getDailyLimits(channelIds: string[]) {
  if (channelIds.length === 0) return [] as DailyLimit[]
  const { data } = await gql<{ dailyPostingLimits: DailyLimit[] }>(
    `query Limits($channelIds: [ChannelId!]!) {
      dailyPostingLimits(input: { channelIds: $channelIds }) {
        channelId
        isAtLimit
        scheduled
      }
    }`,
    { channelIds },
  )
  return data.dailyPostingLimits
}
