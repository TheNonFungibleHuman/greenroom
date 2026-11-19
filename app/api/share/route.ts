import { NextResponse } from 'next/server'
import { randomBytes } from 'crypto'
import { loadBrand } from '@/lib/data'
import { createShareToken, type SharePayload, type SharedPost } from '@/lib/review'
import { readShare, saveShare, saveShareAs, shareIdForOrg } from '@/lib/share-store'
import { DEMO_SHARE_ID } from '@/lib/demo-share'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * Turns the current week into a shareable review link. The caller supplies the
 * posts and their content item ids, so the link is exactly what the owner is
 * looking at — no re-derivation, no drift.
 *
 * The payload goes to the store and the link carries a short id, so the client's page can
 * re-read it and stay current as the week changes. If no store is attached the
 * payload is signed into the link itself: longer, but sharing still works.
 *
 * The demo used to always answer with the same fixed id, which meant two different
 * weeks produced the same address. It now gets its own id like any other share, and
 * only falls back to the fixed one if the store refuses the write.
 */
export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      weekOffset?: number
      posts?: SharedPost[]
      /** What the owner calls themselves; Buffer only gives us an organisation. */
      ownerName?: string
    }
    const brand = await loadBrand()
    const posts = body.posts ?? []
    if (posts.length === 0) {
      return NextResponse.json({ error: 'Nothing to share yet.' }, { status: 400 })
    }

    const payload: SharePayload = {
      v: 1,
      demo: brand.mode === 'demo',
      orgName: brand.orgName,
      ownerName: body.ownerName?.trim() || brand.ownerName,
      weekOffset: body.weekOffset ?? 0,
      posts,
      ts: Date.now(),
    }

    if (payload.demo) {
      // Seven characters at this scale: 42 bits, short enough to read out loud. The
      // loop costs one read and stops a collision from silently overwriting a share.
      const newId = () => randomBytes(6).toString('base64url').slice(0, 7)
      let id = newId()
      for (let attempt = 0; attempt < 5 && (await readShare(id)); attempt++) id = newId()
      const stored = await saveShareAs(id, payload)
      const chosen = stored ? id : DEMO_SHARE_ID
      return NextResponse.json({ token: chosen, path: `/r/${chosen}`, stored })
    }

    const id = await saveShare(payload)
    if (id) {
      // One link per organisation, for life. The week's own record is written so the
      // merge knows what this week contains; the address handed back is the permanent one.
      const orgId = shareIdForOrg(brand.orgName)
      return NextResponse.json({ token: orgId, path: `/r/${orgId}`, stored: true })
    }

    const token = createShareToken(payload)
    return NextResponse.json({ token, path: `/r/${token}`, stored: false })
  } catch {
    return NextResponse.json({ error: 'Could not create a review link.' }, { status: 500 })
  }
}
