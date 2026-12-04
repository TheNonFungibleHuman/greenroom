import { NextResponse } from 'next/server'
import { readShareToken, type SharePayload, type SharedPost } from '@/lib/review'
import {
  appendNote,
  approvePost,
  isShareId,
  readApprovals,
  readOrgShare,
  readShare,
  resolveReviewSlug,
  resolveReviewSlugRecord,
  saveShare,
  shareIdForOrg,
} from '@/lib/share-store'
import { addNote, createDraftItem, promoteDraft } from '@/lib/writes'
import { getSession } from '@/lib/session'
import { loadOrgTokens } from '@/lib/token-store'
import { readOrg } from '@/lib/data'
import { addNotice, fireWebhook, noticeLine, readNotifySettings } from '@/lib/notifs'
import { DEMO_SHARE_ID, addDemoNote, approveDemoPost, demoApproved, demoSharePayload } from '@/lib/demo-share'
import { appendShareAuditEvent } from '@/lib/audit'
import { invalidateReviewThreadCache, loadReviewPayload } from '@/lib/review-loader'
import { randomBytes } from 'crypto'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

type Ctx = { params: Promise<{ token: string }> }

/** Deterministic, so a retried approve reuses the item instead of making a second one. */
function stableUuid(seed: string): string {
  let h = 0x811c9dc5
  const out: number[] = []
  for (let i = 0; i < seed.length; i++) h = ((h ^ seed.charCodeAt(i)) * 0x01000193) >>> 0
  for (let i = 0; i < 4; i++) {
    h = (h * 0x01000193) >>> 0
    out.push((h >>> 24) & 0xff, (h >>> 16) & 0xff, (h >>> 8) & 0xff, h & 0xff)
  }
  const b = Buffer.from(out.slice(0, 16))
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const hex = b.toString('hex')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`
}

/**
 * Whether this request can write to Buffer at all.
 *
 * The link carries a `demo` flag from the moment it was minted, but that is a fact about
 * the link, not about the session reading it. A person who connected a real account and
 * then shared a link must get real writes, so the decision comes from the live session.
 */
/**
 * Buffer's limit is a rolling window — roughly 110 requests per 15 minutes — not a daily
 * budget. That makes a client refreshing the review link expensive: one load reads the
 * note thread of every post (a call each) plus the member list, so five posts is six
 * calls, and a few refreshes empty the window for everyone.
 *
 * The thread is cached for a minute and dropped the moment this link writes something,
 * so the client still sees their own note the instant they leave it.
 */
const COMMENT_WINDOW_MS = 10 * 60_000
const COMMENT_MAX_PER_WINDOW = 30
const COMMENT_MAX_CHARS = 2000
const commentHits = new Map<string, number[]>()

function allowComment(shareKey: string): boolean {
  const now = Date.now()
  const recent = (commentHits.get(shareKey) ?? []).filter((t) => now - t < COMMENT_WINDOW_MS)
  if (recent.length >= COMMENT_MAX_PER_WINDOW) {
    commentHits.set(shareKey, recent)
    return false
  }
  recent.push(now)
  commentHits.set(shareKey, recent)
  return true
}

async function liveOrg(): Promise<string | null> {
  try {
    const session = await getSession()
    if (session.mode !== 'real' || !session.tokens?.access) return null
    if (session.orgId) return session.orgId
    // Sessions minted before the organisation was stored on the session still hold a
    // valid token, so ask Buffer who they are rather than silently going read-only.
    const org = await readOrg()
    return org?.orgId ?? null
  } catch {
    return null
  }
}


/**
 * The client's view of a shared week.
 *
 * A short id is read from the store, so the page reflects the calendar as it stands
 * now. A signed token is still accepted — those are links minted before the store
 * existed, and they keep working.
 *
 * This endpoint holds no state of its own: the conversation comes from Buffer's note
 * thread, and approval is a promotion of the content item — the same mutation the
 * owner would call.
 */
export async function GET(_req: Request, { params }: Ctx) {
  const { token: rawToken } = await params
  const url = new URL(_req.url)

  if (url.searchParams.get('light') === '1') {
    if (rawToken === DEMO_SHARE_ID) {
      return NextResponse.json({ ts: demoSharePayload().ts ?? 0, approved: demoApproved(), demo: true })
    }
    const [slugRecord, directShare, directApproved] = await Promise.all([
      resolveReviewSlugRecord(rawToken).catch(() => null),
      isShareId(rawToken) ? readOrgShare(rawToken).catch(() => null) : Promise.resolve(null),
      isShareId(rawToken) ? readApprovals(rawToken).catch(() => [] as string[]) : Promise.resolve([] as string[]),
    ])
    const token = slugRecord?.shareId ?? rawToken
    const share =
      (token === rawToken ? directShare : await readOrgShare(token).catch(() => null)) ??
      (isShareId(token) ? await readShare(token).catch(() => null) : readShareToken(token))
    if (!share) {
      if (slugRecord) return NextResponse.json({ ts: 0, approved: [], demo: false })
      return NextResponse.json({ error: 'This review link is not valid.' }, { status: 404 })
    }
    const approved =
      token === rawToken ? directApproved : isShareId(token) ? await readApprovals(token).catch(() => [] as string[]) : []
    return NextResponse.json({ ts: share.ts, approved, demo: !!share.demo })
  }

  const syncBuffer = url.searchParams.get('sync') === '1'
  const loaded = await loadReviewPayload(rawToken, { syncBuffer })
  if (loaded.kind === 'not_found') {
    return NextResponse.json({ error: 'This review link is not valid.' }, { status: 404 })
  }
  if (loaded.kind === 'redirect') {
    return NextResponse.redirect(new URL(`/api/review/${loaded.permanentId}`, url.origin))
  }
  return NextResponse.json(loaded.data)
}

/**
 * Nothing in here is allowed to escape as a bare 500.
 *
 * A client leaving a note got an error page with no body when Buffer refused — the
 * thrown error had nowhere to go. The handler now always answers with JSON, so the
 * screen can say what happened instead of showing nothing.
 */
export async function POST(req: Request, ctx: Ctx) {
  try {
    return await handlePost(req, ctx)
  } catch (e) {
    return NextResponse.json(
      {
        ok: false,
        error: 'write_failed',
        message: (e as Error)?.message || 'That did not go through. Try again.',
      },
      { status: 502 },
    )
  }
}

async function handlePost(req: Request, { params }: Ctx) {
  const { token: rawToken } = await params
  const token = (await resolveReviewSlug(rawToken).catch(() => null)) ?? rawToken

  const body = (await req.json().catch(() => ({}))) as {
    action?: 'comment' | 'reply' | 'approve'
    postId?: string
    text?: string
    clientName?: string
    ownerName?: string
  }

  // The demo calendar has no stored payload to look up, so it is handled before the
  // lookup rather than after it.
  if (token === DEMO_SHARE_ID) {
    const postId = body.postId ?? ''
    if (body.action === 'comment' || body.action === 'reply') {
      const text = (body.text ?? '').trim()
      if (!text) return NextResponse.json({ error: 'Write something first.' }, { status: 400 })
      const isReply = body.action === 'reply'
      const label = isReply ? body.ownerName?.trim() || 'Owner' : body.clientName?.trim() || 'Client'
      const note = addDemoNote(postId, label, text)
      await appendShareAuditEvent(DEMO_SHARE_ID, {
        postId,
        kind: 'commented',
        actor: label,
        actorRole: isReply ? 'owner' : 'client',
        detail: text,
      })
      return NextResponse.json({
        ok: true,
        stored: true,
        simulated: true,
        note: { ...note, authorRole: isReply ? 'owner' : 'client' },
        noteId: note.id,
      })
    }
    if (body.action === 'approve') {
      approveDemoPost(postId)
      await appendShareAuditEvent(DEMO_SHARE_ID, {
        postId,
        kind: 'approved',
        actor: body.clientName?.trim() || 'Client',
        actorRole: 'client',
      })
      return NextResponse.json({ ok: true, stored: true, simulated: true, scheduled: true })
    }
    return NextResponse.json({ error: 'Unknown action.' }, { status: 400 })
  }

  // The link may be the organisation's permanent address, or a week address minted before
  // there was one. Both have to work — and the write belongs to the permanent address, or
  // the owner's week looks in one place while the note landed in another.
  const orgShare = await readOrgShare(token).catch(() => null)
  const weekShare = orgShare
    ? null
    : isShareId(token)
      ? await readShare(token)
      : readShareToken(token)
  const share = orgShare ?? weekShare
  if (!share) return NextResponse.json({ error: 'This review link is not valid.' }, { status: 404 })

  /** Where this link's notes and approvals are filed. */
  const storeId = share.demo
    ? token
    : orgShare
      ? token
      : (share.orgId || share.orgName)
        ? shareIdForOrg(share.orgId || share.orgName)
        : token
  if (!share) {
    return NextResponse.json({ error: 'This review link is not valid.' }, { status: 404 })
  }

  const post = share.posts.find((p) => p.id === body.postId)
  if (!post) return NextResponse.json({ error: 'That post is not part of this link.' }, { status: 404 })

  /** Create the Buffer content item for a shared post that has never been sent. */
  async function ensureItem(orgId: string, item: SharedPost, headless: boolean): Promise<string | null> {
    if (item.contentItemId) return item.contentItemId
    const made = await createDraftItem({
      organizationId: orgId,
      text: item.text,
      title: item.pillar ? `${item.pillar} planned` : undefined,
      targetDate: item.dueAt,
      imageUrl: item.imageUrl,
      correlationId: stableUuid(`${token}:${item.id}`),
      headless,
    })
    return made.ok ? made.value.id : null
  }

  /**
   * A draft item that is definitely new.
   *
   * The share remembers a `contentItemId`, and that item can stop existing — deleted in
   * Buffer, or left behind by another organisation. Buffer then answers "PostGroup not
   * found" and the note or approval goes nowhere. Rebuilding once turns a dead end into
   * a post that schedules.
   */
  async function recreateItem(orgId: string, item: SharedPost, headless: boolean): Promise<string | null> {
    const made = await createDraftItem({
      organizationId: orgId,
      text: item.text,
      title: item.pillar ? `${item.pillar} planned` : undefined,
      targetDate: item.dueAt,
      imageUrl: item.imageUrl,
      // A fresh id on purpose: the old one is what Buffer no longer recognises.
      correlationId: randomBytes(12).toString('hex'),
      headless,
    })
    return made.ok ? made.value.id : null
  }

  const gone = (message?: string) => /not found|unknown content ?item|does not exist/i.test(message ?? '')

  if (body.action === 'comment') {
    if (!allowComment(storeId)) {
      return NextResponse.json(
        { error: 'Too many notes in a short time. Wait a few minutes and try again.' },
        { status: 429 },
      )
    }
    const text = (body.text ?? '').trim().slice(0, COMMENT_MAX_CHARS)
    if (!text) return NextResponse.json({ error: 'Write something first.' }, { status: 400 })

    const label = body.clientName?.trim() || 'Client'

    // Store it first: the owner's week reads this to show that a note is waiting, and
    // it is the record of the conversation if Buffer is unreachable.
    if (isShareId(token)) {
      await appendNote(storeId, { postId: post.id, authorName: label, authorRole: 'client', text })
      // The cached thread predates this note; drop it so the next read is the truth.
      invalidateReviewThreadCache(storeId)
    }

    // The client's history entry belongs to the share, not to Buffer. It is written
    // before any Buffer call, so a note still appears in the timeline when the account
    // is unreachable.
    await appendShareAuditEvent(storeId, {
      postId: post.id,
      kind: 'commented',
      actor: label,
      actorRole: 'client',
      detail: text,
    }).catch(() => null)

    const sessionOrgId = await liveOrg()
    const orgId = share.orgId || sessionOrgId
    if (!orgId || share.demo) {
      return NextResponse.json({ ok: true, simulated: Boolean(share.demo), stored: true, mentioned: share.orgName })
    }

    // Notify the owner immediately in Greenroom (and webhook) regardless of whether
    // the anonymous client has a Buffer session cookie.
    try {
      const notice = await addNotice(orgId, {
        kind: 'note',
        text,
        author: label,
        postId: post.id,
        postText: post.text ?? '',
        channelName: post.channelName || post.service || 'a post',
        weekOffset: share.weekOffset ?? 0,
      })
      const settings = await readNotifySettings(orgId)
      if (settings.enabled && settings.webhookUrl) {
        await fireWebhook(settings.webhookUrl, noticeLine(notice))
      }
    } catch {
      /* notification failures must not block saving the client's note */
    }

    const headless = !sessionOrgId && Boolean(await loadOrgTokens(orgId))
    if (!sessionOrgId && !headless) {
      return NextResponse.json({ ok: true, stored: true, simulated: false, mentioned: share.orgName })
    }

    let itemId = await ensureItem(orgId, post, headless)
    if (!itemId) {
      return NextResponse.json(
        { ok: true, stored: true, simulated: false, message: 'Saved here, but Buffer would not take a draft for it.' },
        { status: 200 },
      )
    }

    let res: Awaited<ReturnType<typeof addNote>>
    try {
      res = await addNote({ contentItemId: itemId, text, ...(headless ? { orgId } : {}) })
      if (!res.ok && gone(res.message)) {
        const rebuilt = await recreateItem(orgId, post, headless)
        if (rebuilt) {
          itemId = rebuilt
          res = await addNote({ contentItemId: rebuilt, text, ...(headless ? { orgId } : {}) })
        }
      }
    } catch (e) {
      return NextResponse.json(
        {
          ok: true,
          stored: true,
          simulated: false,
          message: `Saved here, but Buffer did not take it: ${(e as Error).message}`,
        },
        { status: 200 },
      )
    }

    return NextResponse.json(
      {
        ok: res.ok,
        stored: true,
        simulated: false,
        ...(res.ok ? { noteId: res.value.id, contentItemId: itemId } : { message: res.message }),
      },
      { status: res.ok ? 200 : 400 },
    )
  }

  if (body.action === 'reply') {
    const text = (body.text ?? '').trim().slice(0, COMMENT_MAX_CHARS)
    if (!text) return NextResponse.json({ error: 'Write a reply first.' }, { status: 400 })

    const sessionOrgId = await liveOrg()
    if (!share.demo && !sessionOrgId) {
      return NextResponse.json({ error: 'Sign in to reply to client notes.' }, { status: 401 })
    }
    if (!share.demo && share.orgId && sessionOrgId && share.orgId !== sessionOrgId) {
      return NextResponse.json({ error: 'You cannot reply to another organisation’s review link.' }, { status: 403 })
    }

    const label = body.ownerName?.trim() || share.ownerName || share.orgName || 'You'
    const stored = isShareId(storeId)
      ? await appendNote(storeId, { postId: post.id, authorName: label, authorRole: 'owner', text })
      : null
    if (isShareId(storeId)) invalidateReviewThreadCache(storeId)

    await appendShareAuditEvent(storeId, {
      postId: post.id,
      kind: 'commented',
      actor: label,
      actorRole: 'owner',
      detail: text,
    }).catch(() => null)

    if (!share.demo && sessionOrgId && post.contentItemId) {
      await addNote({ contentItemId: post.contentItemId, text }).catch(() => null)
    }

    return NextResponse.json({
      ok: true,
      stored: Boolean(stored),
      note: stored ?? {
        id: randomBytes(6).toString('base64url'),
        postId: post.id,
        authorName: label,
        authorRole: 'owner',
        text,
        createdAt: new Date().toISOString(),
      },
    })
  }

  if (body.action === 'approve') {
    // Record it whatever else happens. With no live Buffer session the promotion is
    // simulated, but the client still approved and the owner still has to be told.
    if (isShareId(token)) {
      await approvePost(storeId, post.id)
      invalidateReviewThreadCache(storeId)
    }

    // Approval is the event the whole product promises, so it is recorded here even
    // when Buffer is down and the promotion is simulated.
    await appendShareAuditEvent(storeId, {
      postId: post.id,
      kind: 'approved',
      actor: body.clientName?.trim() || 'Client',
      actorRole: 'client',
    }).catch(() => null)

    const sessionOrgId = await liveOrg()
    const orgId = share.orgId || sessionOrgId
    if (share.demo) {
      return NextResponse.json({ ok: true, approved: true, simulated: true, scheduled: true })
    }
    if (!orgId) {
      return NextResponse.json({
        ok: true,
        approved: true,
        simulated: false,
        scheduled: false,
        message: 'Approved. Waiting for the owner to schedule this in Buffer.',
      })
    }

    // Approval is the moment worth telling the owner about: always record the bell
    // notice and fire the webhook even when the client has no Buffer session cookie.
    try {
      const notice = await addNotice(orgId, {
        kind: 'approved',
        text: 'Approved',
        author: body.clientName?.trim() || 'Client',
        postId: post.id,
        postText: post.text ?? '',
        channelName: post.channelName || post.service || 'a post',
        weekOffset: share.weekOffset ?? 0,
      })
      const settings = await readNotifySettings(orgId)
      if (settings.enabled && settings.webhookUrl) {
        await fireWebhook(settings.webhookUrl, noticeLine(notice))
      }
    } catch {
      /* the approval itself must not fail because a notice could not be written */
    }

    const headless = !sessionOrgId && Boolean(await loadOrgTokens(orgId))
    if (!sessionOrgId && !headless) {
      return NextResponse.json({
        ok: true,
        approved: true,
        simulated: false,
        scheduled: false,
        message: 'Approved and owner notified. Waiting for Buffer connection to schedule.',
      })
    }

    let itemId: string | null = null
    let res: Awaited<ReturnType<typeof promoteDraft>> | null = null
    try {
      itemId = await ensureItem(orgId, post, headless)
      if (itemId) {
        res = await promoteDraft({
          contentItemId: itemId,
          ...(headless ? { orgId } : {}),
          posts: [
            {
              channelId: post.channelId,
              text: post.text,
              dueAt: post.dueAt,
              imageUrl: post.imageUrl,
              service: post.service,
            },
          ],
        })
      }
      // The remembered content item can be gone. Build a new one and try once more.
      if (res && !res.ok && gone(res.message)) {
        const rebuilt = await recreateItem(orgId, post, headless)
        if (rebuilt) {
          itemId = rebuilt
          res = await promoteDraft({
            contentItemId: rebuilt,
            ...(headless ? { orgId } : {}),
            posts: [
              {
                channelId: post.channelId,
                text: post.text,
                dueAt: post.dueAt,
                imageUrl: post.imageUrl,
                service: post.service,
              },
            ],
          })
        }
      }
    } catch (e) {
      return NextResponse.json({
        ok: true,
        approved: true,
        simulated: false,
        scheduled: false,
        message: `Approved. Scheduling is waiting on Buffer: ${(e as Error).message}`,
      })
    }

    if (!itemId || !res) {
      return NextResponse.json({
        ok: true,
        approved: true,
        simulated: false,
        scheduled: false,
        message: 'Approved. Buffer would not take a draft for it yet.',
      })
    }

    return NextResponse.json(
      {
        ok: res.ok,
        approved: true,
        simulated: false,
        scheduled: res.ok,
        contentItemId: itemId,
        ...(res.ok ? { postId: res.value[0]?.id } : { message: res.message }),
      },
      { status: res.ok ? 200 : 200 },
    )
  }
  return NextResponse.json({ error: 'Unknown action.' }, { status: 400 })
}
