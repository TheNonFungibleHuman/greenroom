import { NextResponse } from 'next/server'
import { BufferError } from '@/lib/buffer'
import { loadBrand, invalidateBrand } from '@/lib/data'
import { addNote, createDraftItem, createPostDirect, deleteContentItem, listMembers, promoteDraft } from '@/lib/writes'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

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
      // Anything that changes what Buffer holds makes the stored account read wrong.
      // Marking it stale here costs nothing and means the next load re-reads rather than
      // showing a history that predates the post it just created.
      if (brand.mode === 'real') await invalidateBrand(brand.orgId, brand.accountType)
      const drafts = body.drafts ?? []
      const results: Result[] = []

      for (const d of drafts) {
        if (brand.mode === 'demo') {
          results.push({ draftId: d.id, contentItemId: `sim-${d.id}`, scheduled: false, via: 'simulated' })
          continue
        }
        const made = await createDraftItem({
          organizationId: brand.orgId,
          text: d.text,
          title: d.pillar ? `${d.pillar} — planned` : undefined,
          targetDate: d.dueAt,
          imageUrl: d.imageUrl,
          // Idempotent per draft id, so a retry cannot duplicate the item.
          correlationId: stableUuid(d.id),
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
        // A throttle will refuse every remaining draft the same way; stop asking.
        if (!made.ok && 'retryAt' in made && made.retryAt) break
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

    // promote
    if (brand.mode === 'real') await invalidateBrand(brand.orgId, brand.accountType)
    const items = body.items ?? []
    const results: Result[] = []

    for (const it of items) {
      if (brand.mode === 'demo') {
        results.push({ draftId: it.draftId, contentItemId: it.contentItemId, scheduled: true, via: 'simulated' })
        continue
      }

      const promoted = await promoteDraft({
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

      if (promoted.ok) {
        results.push({
          draftId: it.draftId,
          contentItemId: it.contentItemId,
          postId: promoted.value[0]?.id,
          scheduled: true,
          via: 'content-item',
        })
        continue
      }

      // The content-item path is experimental. If it fails, fall back to the
      // stable single-post mutation and say which path actually ran.
      const direct = await createPostDirect({
        channelId: it.channelId,
        text: it.text,
        dueAt: it.dueAt,
        imageUrl: it.imageUrl,
        thread: it.thread,
        service: it.service,
      })
      results.push({
        draftId: it.draftId,
        contentItemId: it.contentItemId,
        postId: direct.ok ? direct.value.id : undefined,
        scheduled: direct.ok,
        via: direct.ok ? 'createPost' : 'content-item',
        message: direct.ok ? undefined : `${promoted.message} / ${direct.message}`,
      })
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
  let h2 = 0x01000193
  const out: number[] = []
  for (let i = 0; i < seed.length; i++) {
    h1 = (h1 ^ seed.charCodeAt(i)) * 0x01000193
    h2 = (h2 + seed.charCodeAt(i) * (i + 7)) >>> 0
  }
  for (let i = 0; i < 4; i++) {
    h1 = (h1 * 0x01000193) >>> 0
    h2 = (h2 ^ h1) >>> 0
    out.push(h1, h2)
  }
  const hex = out.map((n) => (n >>> 0).toString(16).padStart(8, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`
}
