import { NextResponse } from 'next/server'
import { loadBrand } from '@/lib/data'
import { createShareToken, type SharePayload, type SharedPost } from '@/lib/review'
import { saveShare } from '@/lib/share-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * Turns the current week into a shareable review link. The caller supplies the
 * posts and their content item ids, so the link is exactly what the owner is
 * looking at — no re-derivation, no drift.
 *
 * The payload goes to Blob and the link carries a short id, so the client's page can
 * re-read it and stay current as the week changes. If no store is attached the
 * payload is signed into the link itself: longer, but sharing still works.
 */
export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      weekOffset?: number
      posts?: SharedPost[]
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
      ownerName: brand.ownerName,
      weekOffset: body.weekOffset ?? 0,
      posts,
      ts: Date.now(),
    }

    const id = await saveShare(payload)
    if (id) {
      return NextResponse.json({ token: id, path: `/r/${id}`, stored: true })
    }

    const token = createShareToken(payload)
    return NextResponse.json({ token, path: `/r/${token}`, stored: false })
  } catch {
    return NextResponse.json({ error: 'Could not create a review link.' }, { status: 500 })
  }
}
