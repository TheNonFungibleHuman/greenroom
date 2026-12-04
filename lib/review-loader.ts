import { readShareToken, type SharePayload, type SharedPost } from '@/lib/review'
import {
  isShareId,
  readApprovals,
  readNotes,
  readOrgShare,
  readShare,
  resolveReviewSlugRecord,
  saveShare,
  shareIdForOrg,
} from '@/lib/share-store'
import { listNotes, type ReviewNote } from '@/lib/writes'
import { getSession } from '@/lib/session'
import { readAccount } from '@/lib/accounts'
import { DEMO_SHARE_ID, demoApproved, demoAudit, demoSharePayload, demoThreads } from '@/lib/demo-share'
import { readAuditForShare, type PostEvent } from '@/lib/audit'

export type ReviewPayload = {
  orgName: string
  weekOffset: number
  demo: boolean
  owner: string
  ts?: number
  posts: SharedPost[]
  threads: Record<string, ReviewNote[]>
  audit: Record<string, PostEvent[]>
  approved: string[]
}

export type ReviewLoadResult =
  | { kind: 'ok'; token: string; data: ReviewPayload }
  | { kind: 'redirect'; permanentId: string }
  | { kind: 'not_found' }

const threadCache = new Map<string, { at: number; threads: Record<string, ReviewNote[]>; owner?: string }>()
const THREAD_TTL = 15 * 60_000

// Short in-process payload cache for public review pages (invalidated immediately on writes).
// Only serves anonymous reads (never caches viewer-specific owner audit merges).
const payloadCache = new Map<string, { at: number; result: ReviewLoadResult }>()
const PAYLOAD_TTL = 20_000

export function invalidateReviewThreadCache(token: string): void {
  invalidateReviewCache(token)
}

export function invalidateReviewCache(token: string): void {
  threadCache.delete(token)
  payloadCache.delete(token)
  for (const [key, entry] of payloadCache) {
    if (entry.result.kind === 'ok' && entry.result.token === token) {
      payloadCache.delete(key)
    }
  }
}

function verbatim(text: string): string {
  const framed = text
    .trim()
    .match(/^Client note · .{1,60}? — [“"]([\s\S]*?)[”"]\s*(?:\nRe:\s*[“"][\s\S]*?[”"])?\s*$/)
  return framed ? framed[1].trim() : text.trim()
}

/**
 * Resolve and load a client review payload with parallel R2 reads.
 * Shared by both SSR (`app/r/[token]/page.tsx`) and `GET /api/review/[token]`
 * so initial page loads hydrate in one server render with zero client fetch waterfall.
 */
export async function loadReviewPayload(
  rawToken: string,
  options: { syncBuffer?: boolean } = {},
): Promise<ReviewLoadResult> {
  if (!options.syncBuffer) {
    const cachedPayload = payloadCache.get(rawToken)
    if (cachedPayload && Date.now() - cachedPayload.at < PAYLOAD_TTL) {
      // Only return the cached public payload for anonymous viewers so signed-in owners
      // always see their merged owner-side history.
      const viewer = await getSession().catch(() => ({}) as Awaited<ReturnType<typeof getSession>>)
      if (viewer.mode !== 'real') return cachedPayload.result
    }
  }
  if (rawToken === DEMO_SHARE_ID) {
    const payload = demoSharePayload()
    return {
      kind: 'ok',
      token: DEMO_SHARE_ID,
      data: {
        orgName: payload.orgName,
        weekOffset: payload.weekOffset,
        demo: true,
        owner: payload.ownerName ?? payload.orgName,
        ts: payload.ts,
        posts: payload.posts,
        threads: demoThreads(),
        audit: demoAudit(),
        approved: demoApproved(),
      },
    }
  }

  // Wave 1: look up slug mapping and direct org share in parallel so canonical
  // share IDs never pay an extra sequential R2 round-trip for a 404 slug lookup.
  const [slugRecord, directShare] = await Promise.all([
    resolveReviewSlugRecord(rawToken).catch(() => null),
    isShareId(rawToken) ? readOrgShare(rawToken).catch(() => null) : Promise.resolve(null),
  ])

  const token = slugRecord?.shareId ?? rawToken
  let share: SharePayload | null = token === rawToken ? directShare : await readOrgShare(token).catch(() => null)

  if (!share) {
    const week = isShareId(token) ? await readShare(token).catch(() => null) : readShareToken(token)
    if (!week) {
      if (slugRecord) {
        const acct = await readAccount(slugRecord.orgId).catch(() => null)
        return {
          kind: 'ok',
          token,
          data: {
            orgName: acct?.orgName || 'Greenroom',
            weekOffset: 0,
            demo: false,
            owner: acct?.orgName || 'Greenroom',
            ts: 0,
            posts: [],
            threads: {},
            audit: {},
            approved: [],
          },
        }
      }
      return { kind: 'not_found' }
    }

    if (isShareId(token) && (week.orgId || week.orgName) && !week.demo) {
      const permanentId = shareIdForOrg(week.orgId || week.orgName)
      const already = await readOrgShare(permanentId).catch(() => null)
      const folded = already ? true : await saveShare(week).catch(() => null)
      if (folded) return { kind: 'redirect', permanentId }
    }
    share = week
  }

  // Wave 2: read approvals, stored notes, and viewer session concurrently.
  const auditId = share.demo
    ? token
    : share.orgId || share.orgName
      ? shareIdForOrg(share.orgId || share.orgName)
      : token

  const [approvedIds, storedNotes, viewer] = await Promise.all([
    isShareId(token) ? readApprovals(token).catch(() => [] as string[]) : Promise.resolve([] as string[]),
    isShareId(token)
      ? readNotes(token).catch(() => ({}) as Record<string, ReviewNote[]>)
      : Promise.resolve({} as Record<string, ReviewNote[]>),
    getSession().catch(() => ({}) as Awaited<ReturnType<typeof getSession>>),
  ])

  const now = Date.now()
  share = {
    ...share,
    posts: share.posts.filter((p) => Date.parse(p.dueAt) >= now || approvedIds.includes(p.id)),
  }

  const viewerOrgId = viewer.mode === 'real' ? viewer.orgId : undefined
  const withNotes = new Set(Object.keys(storedNotes))
  const syncBuffer = Boolean(options.syncBuffer)
  const cached = threadCache.get(token)
  const usingCache = !syncBuffer && !!cached && Date.now() - cached.at < THREAD_TTL

  const threads: Record<string, ReviewNote[]> = {}
  let owner: string | undefined

  const bufferSyncPromise = (async () => {
    if (!share.demo && usingCache) {
      Object.assign(threads, cached!.threads)
      owner = cached!.owner
    } else if (!share.demo && syncBuffer) {
      await Promise.all(
        share.posts
          .filter((p) => p.contentItemId && withNotes.has(p.id))
          .map(async (p) => {
            try {
              threads[p.id] = await listNotes(p.contentItemId!, share.orgId)
            } catch {
              threads[p.id] = []
            }
          }),
      )
      owner = share.ownerName || undefined
    } else if (!share.demo) {
      owner = share.ownerName || undefined
    }
  })()

  // Wave 3 (overlapped with optional Buffer sync): read audit log filtered to visible posts.
  const [, audit] = await Promise.all([
    bufferSyncPromise,
    readAuditForShare(
      auditId,
      share.posts.map((p) => p.id),
      { orgId: viewerOrgId, demo: Boolean(share.demo) },
    ).catch(() => ({}) as Record<string, PostEvent[]>),
  ])

  for (const key of Object.keys(threads)) {
    threads[key] = threads[key].map((n) => ({ ...n, text: verbatim(n.text) }))
  }

  if (isShareId(token)) {
    const norm = (s: string) =>
      s
        .toLowerCase()
        .replace(/^[^:]{1,40}:\s*/, '')
        .replace(/\s+/g, ' ')
        .trim()

    for (const [postId, list] of Object.entries(storedNotes)) {
      const existing = (threads[postId] ?? []).map((n) => norm(n.text))
      const fresh = list
        .filter((n) => {
          const mine = norm(n.text)
          if (!mine) return true
          return !existing.some((theirs) => theirs === mine || theirs.includes(mine) || mine.includes(theirs))
        })
        .map((n) => ({
          id: n.id,
          text: verbatim(n.text),
          authorName: n.authorName,
          ...(n.authorRole ? { authorRole: n.authorRole } : {}),
          createdAt: n.createdAt,
        }))
      threads[postId] = [...(threads[postId] ?? []), ...fresh]
    }
  }

  for (const key of Object.keys(threads)) {
    threads[key].sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)))
  }

  if (!share.demo && !usingCache) {
    threadCache.set(token, { at: Date.now(), threads, owner })
  }

  const result: ReviewLoadResult = {
    kind: 'ok',
    token,
    data: {
      orgName: share.orgName,
      weekOffset: share.weekOffset,
      demo: Boolean(share.demo),
      owner: owner ?? share.ownerName ?? share.orgName,
      ts: share.ts,
      posts: share.posts,
      threads,
      audit,
      approved: approvedIds,
    },
  }

  if (!viewerOrgId && !options.syncBuffer) {
    const nowAt = Date.now()
    payloadCache.set(rawToken, { at: nowAt, result })
    if (token !== rawToken) payloadCache.set(token, { at: nowAt, result })
  }

  return result
}
