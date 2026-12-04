import { NextResponse } from 'next/server'
import { readShareToken, type SharePayload, type SharedPost } from '@/lib/review'
import {
  appendNote,
  approvePost,
  isShareId,
  readApprovals,
  readNotes,
  readOrgShare,
  readShare,
  resolveReviewSlug,
  resolveReviewSlugRecord,
  saveShare,
  shareIdForOrg,
} from '@/lib/share-store'
import { addNote, createDraftItem, listNotes, promoteDraft, type ReviewNote } from '@/lib/writes'
import { getSession } from '@/lib/session'
import { loadOrgTokens } from '@/lib/token-store'
import { readOrg } from '@/lib/data'
import { readAccount } from '@/lib/accounts'
import { addNotice, fireWebhook, noticeLine, readNotifySettings } from '@/lib/notifs'
import { DEMO_SHARE_ID, addDemoNote, approveDemoPost, demoApproved, demoAudit, demoSharePayload, demoThreads } from '@/lib/demo-share'
import { appendShareAuditEvent, readAuditForShare } from '@/lib/audit'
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
const threadCache = new Map<string, { at: number; threads: Record<string, ReviewNote[]>; owner?: string }>()
const THREAD_TTL = 15 * 60_000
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
  const slugRecord = await resolveReviewSlugRecord(rawToken).catch(() => null)
  const token = slugRecord?.shareId ?? rawToken
  const url = new URL(_req.url)

  /**
   * The demo address is not a stored share.
   *
   * It used to be handled after the store lookup, and `'demo'` fails every check the
   * lookup makes — so the demo branch was unreachable and `/r/demo` answered 404.
   * It is handled first now, exactly as `POST` does.
   */
  if (token === DEMO_SHARE_ID) {
    if (url.searchParams.get('light') === '1') {
      return NextResponse.json({ ts: demoSharePayload().ts ?? 0, approved: demoApproved(), demo: true })
    }
    const payload = demoSharePayload()
    return NextResponse.json({
      ...payload,
      owner: payload.ownerName ?? payload.orgName,
      threads: demoThreads(),
      approved: demoApproved(),
      // The client's own half of the History tab: drafts, sends, notes and approvals.
      audit: demoAudit(),
    })
  }

  /**
   * The cheap half.
   *
   * `?light=1` answers from Greenroom's own store: the share's version stamp and the
   * posts already approved. No Buffer request, so it can be polled every few seconds —
   * which is what makes a new post appear on the client's link immediately, and what
   * makes the owner's "Approved" badge instant.
   */
  // One link per organisation, for life. A week-scoped link folded into it and sends the
  // reader on, so every address already in somebody's inbox keeps working.
  let share: SharePayload | null = await readOrgShare(token)
  if (!share) {
    const week = isShareId(token) ? await readShare(token) : readShareToken(token)
    if (!week) {
      // Valid custom review link whose organisation hasn't shared any posts yet:
      // return a calm empty calendar instead of a broken-link 404.
      if (slugRecord) {
        const acct = await readAccount(slugRecord.orgId).catch(() => null)
        if (url.searchParams.get('light') === '1') {
          return NextResponse.json({ ts: 0, approved: [], demo: false })
        }
        return NextResponse.json({
          orgName: acct?.orgName || 'Greenroom',
          weekOffset: 0,
          demo: false,
          owner: acct?.orgName || undefined,
          ts: 0,
          posts: [],
          threads: {},
          audit: {},
          approved: [],
        })
      }
      return NextResponse.json({ error: 'This review link is not valid.' }, { status: 404 })
    }
    if (isShareId(token) && (week.orgId || week.orgName) && !week.demo) {
      // Fold this week into the permanent link, then answer from there. The redirect
      // stays inside /api so a fetch that follows it still receives JSON, not a page.
      // Demo shares stay on their own 7-character address and never fold into a shared
      // organisation record.
      //
      // Only when there is nothing to fold into: this is a GET, and once the migration
      // has happened for this account it must be read-only — the same request repeated
      // has to leave the store exactly as it found it. If the fold is refused, answer
      // from the week we already have rather than redirecting to an object that does
      // not exist — that redirect was how a stored demo share landed on a 404.
      const permanentId = shareIdForOrg(week.orgId || week.orgName)
      const already = await readOrgShare(permanentId).catch(() => null)
      const folded = already ? true : await saveShare(week).catch(() => null)
      if (folded) return NextResponse.redirect(new URL(`/api/review/${permanentId}`, url.origin))
    }
    share = week
  }

  if (url.searchParams.get('light') === '1') {
    return NextResponse.json({
      ts: share.ts,
      approved: isShareId(token) ? await readApprovals(token) : [],
      demo: !!share.demo,
    })
  }

  const approvedIds = isShareId(token) ? await readApprovals(token) : []

  /**
   * What the client is allowed to see.
   *
   * Everything still ahead, plus anything already approved. A post whose time has passed
   * and was never approved cannot be scheduled any more, so showing it would only invite
   * a click that does nothing.
   */
  const now = Date.now()
  share = {
    ...share,
    posts: share.posts.filter(
      (p) => Date.parse(p.dueAt) >= now || approvedIds.includes(p.id),
    ),
  }

  const threads: Record<string, ReviewNote[]> = {}
  let owner: string | undefined

  // Notes live in our store as well as in Buffer, so the store says which posts even
  // have a conversation. One link now carries months of posts; reading a Buffer thread
  // for every one of them would be dozens of requests out of a 525-a-day budget, and
  // most posts have none.
  const storedNotes: Record<string, ReviewNote[]> = isShareId(token)
    ? await readNotes(token).catch(() => ({}) as Record<string, ReviewNote[]>)
    : {}
  const withNotes = new Set(Object.keys(storedNotes))

  const syncBuffer = url.searchParams.get('sync') === '1'
  const cached = threadCache.get(token)
  const usingCache = !syncBuffer && !!cached && Date.now() - cached.at < THREAD_TTL

  if (!share.demo && usingCache) {
    Object.assign(threads, cached!.threads)
    owner = cached!.owner
  } else if (!share.demo && syncBuffer) {
    // Only hit Buffer's collaborationNotes API when an explicit ?sync=1 is requested.
    // Default loads serve directly from Greenroom's own store (0 Buffer quota spent).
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

  // Notes written before the framing was removed read `Client note · Client — “…”` with a
  // `Re: “…”` line under it. The framing was ours; the words were theirs. Strip it so the
  // client sees their own sentence on every surface, including notes written under the
  // old scheme.
  const verbatim = (text: string) => {
    const framed = text
      .trim()
      .match(/^Client note · .{1,60}? — [“"]([\s\S]*?)[”"]\s*(?:\nRe:\s*[“"][\s\S]*?[”"])?\s*$/)
    return framed ? framed[1].trim() : text.trim()
  }

  for (const key of Object.keys(threads)) {
    threads[key] = threads[key].map((n) => ({ ...n, text: verbatim(n.text) }))
  }

  // Notes left through this link are stored as well as pushed to Buffer, so they
  // survive in the demo and give the owner's week a way to know a note exists
  // without polling Buffer once per post.
  //
  // In live mode that means the same note comes back twice — once from Buffer, once
  // from the store — so the stored copy is dropped when Buffer already has it. Buffer
  // prefixes a note with its author, so a suffix match is what lines the two up.
  if (isShareId(token)) {
    const stored = storedNotes
    const norm = (s: string) =>
      s
        .toLowerCase()
        .replace(/^[^:]{1,40}:\s*/, '')
        .replace(/\s+/g, ' ')
        .trim()

    for (const [postId, list] of Object.entries(stored)) {
      // The two copies now carry the same words, but an older mirrored note still has
      // its framing. Compare by containment in both directions so neither duplicates.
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

  // Oldest first, so a conversation reads in the order it happened.
  for (const key of Object.keys(threads)) {
    threads[key].sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)))
  }

  if (!share.demo && !usingCache) {
    threadCache.set(token, { at: Date.now(), threads, owner })
  }

  // The client's half of the History tab. Events done through the link are filed
  // against the share, and filtered to its posts so one client cannot read another
  // calendar's history.
  const auditId = share.demo ? token : (share.orgId || share.orgName) ? shareIdForOrg(share.orgId || share.orgName) : token
  // An owner previewing their own link sees their half too; an anonymous client has
  // no organisation to merge and reads only the share's log.
  const viewer = await getSession().catch(() => ({}) as Awaited<ReturnType<typeof getSession>>)
  const viewerOrgId = viewer.mode === 'real' ? viewer.orgId : undefined
  const audit = await readAuditForShare(auditId, share.posts.map((p) => p.id), {
    orgId: viewerOrgId,
    demo: Boolean(share.demo),
  })

  return NextResponse.json({
    orgName: share.orgName,
    weekOffset: share.weekOffset,
    demo: Boolean(share.demo),
    owner: owner ?? share.ownerName ?? share.orgName,
    /** The version the page is showing, so a light poll can tell when to re-read. */
    ts: share.ts,
    posts: share.posts,
    threads,
    audit,
    // Without this the client's approval never reached the person waiting for it.
    approved: isShareId(token) ? await readApprovals(token) : [],
  })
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
      threadCache.delete(storeId)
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
    if (isShareId(storeId)) threadCache.delete(storeId)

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
      threadCache.delete(storeId)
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
