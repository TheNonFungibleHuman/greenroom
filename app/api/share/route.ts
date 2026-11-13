import { NextResponse } from 'next/server'
import { loadBrand } from '@/lib/data'
import { createShareToken, type SharedPost } from '@/lib/review'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * Turns the current week into a shareable review link. The caller supplies the
 * posts and their content item ids, so the link is exactly what the owner is
 * looking at — no re-derivation, no drift.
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

    const token = createShareToken({
      v: 1,
      demo: brand.mode === 'demo',
      orgName: brand.orgName,
      weekOffset: body.weekOffset ?? 0,
      posts,
      ts: Date.now(),
    })

    return NextResponse.json({ token, path: `/r/${token}` })
  } catch {
    return NextResponse.json({ error: 'Could not create a review link.' }, { status: 500 })
  }
}
