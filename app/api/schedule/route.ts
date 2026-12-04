import { NextResponse } from 'next/server'
import { BufferError } from '@/lib/buffer'
import { loadBrand, invalidateBrand, patchBrandPosts } from '@/lib/data'
import { addNote, createDraftItem, createPostDirect, deleteContentItem, listMembers, promoteDraft } from '@/lib/writes'
import { recordAuditEvent, type PostEvent, type PostEventInput } from '@/lib/audit'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

/**
 * Write one history entry per post, without ever failing the operation that caused it.
 *
 * The audit log explains what happened; it is not what makes it happen. A store that
 * refuses the log must not turn a scheduled post into an error.
 */
async function recordForPosts(
  brand: { mode: 'demo' | 'real'; orgId: string; orgName: string; ownerName: string },
  postIds: string[],
  event: Omit<PostEventInput, 'postId'>,
): Promise<Record<string, PostEvent>> {
  if (postIds.length === 0) return {}
  const settled = await Promise.allSettled(
    postIds.map(async (postId) => {
      const created = await recordAuditEvent(
        brand.orgId,
        { ...event, postId },
        { demo: brand.mode === 'demo' },
      )
      return [postId, created] as const
    }),
  )
  const out: Record<string, PostEvent> = {}
  for (const r of settled) {
    if (r.status === 'fulfilled') out[r.value[0]] = r.value[1]
  }
  return out
}

type IncomingDraft = {
  id: string
  channelId: string
  text: string
  dueAt: string
  pillar?: string
  imageUrl?: string
}

type Result = {
  draftId: string
  contentItemId?: string
  postId?: string
  scheduled: boolean
  via: 'content-item' | 'createPost' | 'simulated'
  message?: string
  /** Set when Buffer refused on time rather than on content: when it will answer again. */
  retryAt?: number
  auditEvent?: PostEvent
}

/**
 * Lands planned drafts in Buffer.
 *
 * `draft` creates the channel-less content items and stops — that is the client
 * review state, where nothing can publish. `promote` is the approval, and it is
 * the only path from draft to scheduled.
 *
 * The demo never touches the network; it reports `via: 'simulated'` so the UI can
 * say so rather than pretending a post exists.
 */
export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      action?: 'draft' | 'promote' | 'delete'
      drafts?: IncomingDraft[]
      items?: Array<{
        draftId: string
        contentItemId: string
        channelId: string
        text: string
        dueAt: string
        imageUrl?: string
        thread?: string[]
        service?: string
      }>
      note?: { contentItemId: string; text: string }
    }

    const brand = await loadBrand()
    const action = body.action ?? 'promote'

    // A note can be written on its own — that is the client leaving feedback.
    if (body.note) {
      if (brand.mode === 'demo') {
        return NextResponse.json({ ok: true, simulated: true, mentioned: 'Sam Okafor' })
      }

      // The owner is the person whose Buffer account holds the content item, so
      // they are the one who must be notified. Resolve them by scope and mention
      // them explicitly: a typed "@" on its own produces no notification.
      let mention: { urn: string; name: string } | undefined
      try {
        const members = await listMembers({ contentItemId: body.note.contentItemId })
        const owner = members.find((m) => m.name) ?? members[0]
        if (owner?.urn) mention = { urn: owner.urn, name: owner.name }
      } catch {
        // A mention is an enhancement; the comment itself must still land.
      }

      const res = await addNote({ ...body.note, mention })
      return NextResponse.json(
        {
          ok: res.ok,
          mentioned: mention?.name,
          ...(res.ok ? { noteId: res.value.id } : { message: res.message }),
        },
        { status: res.ok ? 200 : 400 },
      )
    }

    if (action === 'draft') {
      // Channel-less drafts do not appear in Brand.posts, so keep the 30-minute Brand cache warm.
      const drafts = body.drafts ?? []
      const results: Result[] = []
      /** Drafts that reached the review state, for the per-post history. */
      const sent: string[] = []

      for (const d of drafts) {
        if (brand.mode === 'demo') {
          results.push({ draftId: d.id, contentItemId: `sim-${d.id}`, scheduled: false, via: 'simulated' })
          sent.push(d.id)
          continue
        }
        const made = await createDraftItem({
          organizationId: brand.orgId,
          text: d.text,
          title: d.pillar ? `${d.pillar} — planned` : undefined,
          targetDate: d.dueAt,
          imageUrl: d.imageUrl,
          // Idempotent per draft id, so a retry cannot duplicate the item.
          correlationId: stableUuid(`${brand.orgId}:${d.id}`),
        }).catch((e: unknown) => {
          // A thrown error here is the interesting kind — a rate limit or a connection
          // problem — and it used to escape the whole request, so the caller only saw
          // "Buffer rejected the draft" with no reason.
          const err = e as BufferError
          return { ok: false as const, message: err?.message ?? 'Buffer rejected the draft.', retryAt: err?.retryAt }
        })
        results.push(
          made.ok
            ? { draftId: d.id, contentItemId: made.value.id, scheduled: false, via: 'content-item' }
            : {
                draftId: d.id,
                scheduled: false,
                via: 'content-item',
                message: made.message,
                ...('retryAt' in made && made.retryAt ? { retryAt: made.retryAt } : {}),
              },
        )
        if (made.ok) sent.push(d.id)
        // A throttle will refuse every remaining draft the same way; stop asking.
        if (!made.ok && 'retryAt' in made && made.retryAt) break
      }

      const auditByPost = await recordForPosts(brand, sent, {
        kind: 'sent',
        actor: brand.ownerName || brand.orgName,
        actorRole: 'owner',
        detail: 'Sent for review',
      })
      for (const r of results) {
        const ev = auditByPost[r.draftId]
        if (ev) r.auditEvent = ev
      }

      return NextResponse.json({ ok: results.every((r) => !r.message), results })
    }

    // delete
    if (action === 'delete') {
      const ids = (body.items ?? []).map((i) => i.contentItemId).filter(Boolean)
      const deleted: Array<{ id: string; ok: boolean; message?: string }> = []
      for (const id of ids) {
        try {
          const res = await deleteContentItem(id)
          deleted.push({ id, ok: res.ok, ...(res.ok ? {} : { message: res.message }) })
        } catch (e) {
          // A refusal is reported, not thrown: the week has already stopped showing it,
          // and the person needs to know if Buffer kept a copy.
          deleted.push({ id, ok: false, message: (e as Error).message })
        }
      }
      if (brand.mode === 'real') await invalidateBrand(brand.orgId, brand.accountType)
      return NextResponse.json({ ok: true, deleted })
    }

    // promote: patch Brand.posts in place after scheduling instead of invalidating up front
    const items = body.items ?? []
    const results: Result[] = []
    /** Items Buffer actually took, for the per-post history. */
    const scheduledForAudit: Array<{ postId: string; via: Result['via'] }> = []

    for (const it of items) {
      if (brand.mode === 'demo') {
        results.push({ draftId: it.draftId, contentItemId: it.contentItemId, scheduled: true, via: 'simulated' })
        scheduledForAudit.push({ postId: it.draftId, via: 'simulated' })
        continue
      }

      let promoted: Awaited<ReturnType<typeof promoteDraft>>
      try {
        promoted = await promoteDraft({
          contentItemId: it.contentItemId,
          posts: [
            {
              channelId: it.channelId,
              text: it.text,
              dueAt: it.dueAt,
              imageUrl: it.imageUrl,
              thread: it.thread,
              service: it.service,
            },
          ],
        })
      } catch (e: unknown) {
        // Transport, auth, or rate-limit failure: never fall back to un-idempotent
        // createPostDirect (which risks duplicate posts if Buffer already processed it),
        // and preserve any items already scheduled earlier in this batch.
        const err = e as BufferError
        results.push({
          draftId: it.draftId,
          contentItemId: it.contentItemId,
          scheduled: false,
          via: 'content-item',
          message: err?.message ?? 'Buffer could not schedule this post.',
          ...(err?.retryAt ? { retryAt: err.retryAt } : {}),
        })
        if (err?.retryAt || err?.code === 'TOKEN_EXPIRED' || err?.code === 'UNAUTHORIZED') break
        continue
      }

      if (promoted.ok) {
        results.push({
          draftId: it.draftId,
          contentItemId: it.contentItemId,
          postId: promoted.value[0]?.id,
          scheduled: true,
          via: 'content-item',
        })
        scheduledForAudit.push({ postId: it.draftId, via: 'content-item' })
        continue
      }

      // Only fall back to createPostDirect when Buffer explicitly rejected the
      // experimental promote mutation with a GraphQL MutationError (no post created).
      let direct: Awaited<ReturnType<typeof createPostDirect>>
      try {
        direct = await createPostDirect({
          channelId: it.channelId,
          text: it.text,
          dueAt: it.dueAt,
          imageUrl: it.imageUrl,
          thread: it.thread,
          service: it.service,
        })
      } catch (e: unknown) {
        const err = e as BufferError
        results.push({
          draftId: it.draftId,
          contentItemId: it.contentItemId,
          scheduled: false,
          via: 'content-item',
          message: `${promoted.message} / ${err?.message ?? 'Buffer rejected the fallback post.'}`,
          ...(err?.retryAt ? { retryAt: err.retryAt } : {}),
        })
        if (err?.retryAt || err?.code === 'TOKEN_EXPIRED' || err?.code === 'UNAUTHORIZED') break
        continue
      }

      results.push({
        draftId: it.draftId,
        contentItemId: it.contentItemId,
        postId: direct.ok ? direct.value.id : undefined,
        scheduled: direct.ok,
        via: direct.ok ? 'createPost' : 'content-item',
        message: direct.ok ? undefined : `${promoted.message} / ${direct.message}`,
      })
      if (direct.ok) scheduledForAudit.push({ postId: it.draftId, via: 'createPost' })
    }

    const auditByPost: Record<string, PostEvent> = {}
    const auditSettled = await Promise.allSettled(
      scheduledForAudit.map(async ({ postId, via }) => {
        const created = await recordAuditEvent(
          brand.orgId,
          {
            postId,
            kind: 'promoted',
            actor: brand.ownerName || brand.orgName,
            actorRole: 'owner',
            detail:
              via === 'createPost'
                ? 'Approved and scheduled directly in Buffer'
                : 'Approved and scheduled in Buffer',
          },
          { demo: brand.mode === 'demo' },
        )
        return [postId, created] as const
      }),
    )
    for (const entry of auditSettled) {
      if (entry.status === 'fulfilled') auditByPost[entry.value[0]] = entry.value[1]
    }
    for (const r of results) {
      const ev = auditByPost[r.draftId]
      if (ev) r.auditEvent = ev
    }

    if (brand.mode === 'real') {
      const newlyScheduled = results
        .filter((r) => r.scheduled && r.postId)
        .map((r) => {
          const src = items.find((i) => i.draftId === r.draftId)
          return {
            id: r.postId!,
            text: src?.text ?? '',
            status: 'scheduled',
            dueAt: src?.dueAt ?? null,
            channelId: src?.channelId ?? '',
            createdAt: new Date().toISOString(),
          }
        })
      if (newlyScheduled.length > 0) {
        await patchBrandPosts(brand.orgId, brand.accountType, newlyScheduled)
      }
    }

    return NextResponse.json({ ok: results.every((r) => r.scheduled), results })
  } catch (err) {
    if (err instanceof BufferError) {
      const status = err.code === 'TOKEN_EXPIRED' || err.code === 'UNAUTHORIZED' ? 401 : 502
      return NextResponse.json({ error: err.code, message: err.message }, { status })
    }
    return NextResponse.json(
      { error: 'UNEXPECTED', message: 'Greenroom could not reach Buffer to schedule this.' },
      { status: 500 },
    )
  }
}

/** Deterministic UUID from a draft id, so the same draft always correlates to one item. */
function stableUuid(seed: string): string {
  let h1 = 0x811c9dc5
  let h2 = 0x9e3779b9
  const out: number[] = []
  for (let i = 0; i < seed.length; i++) {
    const ch = seed.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 0x01000193) >>> 0
    h2 = Math.imul(h2 ^ (ch + i), 0x85ebca6b) >>> 0
  }
  for (let i = 0; i < 4; i++) {
    h1 = Math.imul(h1 ^ (i + 1), 0x01000193) >>> 0
    h2 = (Math.imul(h2, 0x85ebca6b) ^ h1) >>> 0
    out.push(h1, h2)
  }
  const hex = out.map((n) => (n >>> 0).toString(16).padStart(8, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`
}
