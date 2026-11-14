import { NextResponse } from 'next/server'
import { readShareToken, type SharedPost } from '@/lib/review'
import { isShareId, appendNote, readNotes, readShare } from '@/lib/share-store'
import { addNote, listMembers, listNotes, promoteDraft, type ReviewNote } from '@/lib/writes'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

type Ctx = { params: Promise<{ token: string }> }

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
  const { token } = await params
  const share = isShareId(token) ? await readShare(token) : readShareToken(token)
  if (!share) {
    return NextResponse.json({ error: 'This review link is not valid.' }, { status: 404 })
  }

  const threads: Record<string, ReviewNote[]> = {}
  let owner: string | undefined

  if (!share.demo) {
    await Promise.all(
      share.posts
        .filter((p) => p.contentItemId)
        .map(async (p) => {
          try {
            threads[p.id] = await listNotes(p.contentItemId!)
          } catch {
            threads[p.id] = []
          }
        }),
    )

    // Who the client's comments will notify, so the page can say it plainly.
    const first = share.posts.find((p) => p.contentItemId)
    if (first?.contentItemId) {
      try {
        const members = await listMembers({ contentItemId: first.contentItemId })
        owner = (members.find((m) => m.name) ?? members[0])?.name
      } catch {
        /* naming them is a nicety, not a requirement */
      }
    }
  }

  // Notes left through this link are stored as well as pushed to Buffer, so they
  // survive in the demo and give the owner's week a way to know a note exists
  // without polling Buffer once per post.
  //
  // In live mode that means the same note comes back twice — once from Buffer, once
  // from the store — so the stored copy is dropped when Buffer already has it. Buffer
  // prefixes a note with its author, so a suffix match is what lines the two up.
  if (isShareId(token)) {
    const stored = await readNotes(token)
    const norm = (s: string) =>
      s
        .toLowerCase()
        .replace(/^[^:]{1,40}:\s*/, '')
        .replace(/\s+/g, ' ')
        .trim()

    for (const [postId, list] of Object.entries(stored)) {
      const already = new Set((threads[postId] ?? []).map((n) => norm(n.text)))
      const fresh = list
        .filter((n) => !already.has(norm(n.text)))
        .map((n) => ({
          id: n.id,
          text: n.text,
          authorName: n.authorName,
          createdAt: n.createdAt,
        }))
      threads[postId] = [...(threads[postId] ?? []), ...fresh]
    }
  }

  // Oldest first, so a conversation reads in the order it happened.
  for (const key of Object.keys(threads)) {
    threads[key].sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)))
  }

  return NextResponse.json({
    orgName: share.orgName,
    weekOffset: share.weekOffset,
    demo: Boolean(share.demo),
    owner: owner ?? share.ownerName ?? share.orgName,
    posts: share.posts,
    threads,
  })
}

export async function POST(req: Request, { params }: Ctx) {
  const { token } = await params
  const share = isShareId(token) ? await readShare(token) : readShareToken(token)
  if (!share) {
    return NextResponse.json({ error: 'This review link is not valid.' }, { status: 404 })
  }

  const body = (await req.json().catch(() => ({}))) as {
    action?: 'comment' | 'approve'
    postId?: string
    text?: string
    clientName?: string
  }

  const post = share.posts.find((p) => p.id === body.postId)
  if (!post) return NextResponse.json({ error: 'That post is not part of this link.' }, { status: 404 })

  if (body.action === 'comment') {
    const text = (body.text ?? '').trim()
    if (!text) return NextResponse.json({ error: 'Write something first.' }, { status: 400 })

    const label = body.clientName?.trim() || 'Client'

    // Store it first: the owner's week reads this to show that a note is waiting,
    // and in the demo it is the only copy.
    if (isShareId(token)) {
      await appendNote(token, { postId: post.id, authorName: label, text })
    }

    if (share.demo || !post.contentItemId) {
      return NextResponse.json({ ok: true, simulated: true, mentioned: share.orgName })
    }

    // The note goes to Buffer as the client wrote it — no @mention, no "Client:"
    // prefix. Both were our invention; Buffer needs neither to attach the note to the
    // content item, and they made the same comment look like two different notes when
    // it came back from Buffer and from our own store.
    const res = await addNote({
      contentItemId: post.contentItemId,
      text,
    })

    return NextResponse.json(
      {
        ok: res.ok,
        ...(res.ok ? { noteId: res.value.id } : { message: res.message }),
      },
      { status: res.ok ? 200 : 400 },
    )
  }

  if (body.action === 'approve') {
    if (share.demo || !post.contentItemId) {
      return NextResponse.json({ ok: true, simulated: true, scheduled: true })
    }
    const res = await promoteDraft({
      contentItemId: post.contentItemId,
      posts: [{ channelId: post.channelId, text: post.text, dueAt: post.dueAt }],
    })
    return NextResponse.json(
      {
        ok: res.ok,
        scheduled: res.ok,
        ...(res.ok ? { postId: res.value[0]?.id } : { message: res.message }),
      },
      { status: res.ok ? 200 : 400 },
    )
  }

  return NextResponse.json({ error: 'Unknown action.' }, { status: 400 })
}
