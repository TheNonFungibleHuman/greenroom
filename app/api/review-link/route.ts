import { NextResponse } from 'next/server'
import { getSession } from '@/lib/session'
import { readOrg } from '@/lib/data'
import { clearOrgSlug, readOrgSlug, setOrgSlug, shareIdForOrg } from '@/lib/share-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

async function resolveSignedInOrg(): Promise<{ mode: 'demo' | 'real'; orgId: string | null }> {
  const session = await getSession()
  if (session.mode === 'demo') return { mode: 'demo', orgId: null }
  if (session.mode !== 'real') return { mode: 'real', orgId: null }
  const orgId = session.orgId ?? (await readOrg().catch(() => null))?.orgId ?? null
  return { mode: 'real', orgId }
}

export async function GET() {
  const { mode, orgId } = await resolveSignedInOrg()
  if (mode === 'demo') {
    return NextResponse.json({ ok: true, demo: true, shareId: 'demo', slug: null, path: '/r/demo' })
  }
  if (!orgId) {
    return NextResponse.json({ ok: false, error: 'Not signed in.' }, { status: 401 })
  }
  const shareId = shareIdForOrg(orgId)
  const slug = await readOrgSlug(orgId)
  return NextResponse.json({
    ok: true,
    demo: false,
    shareId,
    slug,
    path: `/r/${slug ?? shareId}`,
  })
}

export async function POST(req: Request) {
  const { mode, orgId } = await resolveSignedInOrg()
  if (mode === 'demo') {
    return NextResponse.json(
      { ok: false, error: 'Custom review links require a connected Buffer account.' },
      { status: 400 },
    )
  }
  if (!orgId) {
    return NextResponse.json({ ok: false, error: 'Not signed in.' }, { status: 401 })
  }

  const body = (await req.json().catch(() => ({}))) as { slug?: unknown }
  const raw = typeof body.slug === 'string' ? body.slug.trim() : ''
  const shareId = shareIdForOrg(orgId)

  if (!raw) {
    await clearOrgSlug(orgId)
    return NextResponse.json({ ok: true, shareId, slug: null, path: `/r/${shareId}` })
  }

  const res = await setOrgSlug(orgId, raw)
  if (!res.ok) {
    return NextResponse.json({ ok: false, error: res.error }, { status: res.status })
  }

  return NextResponse.json({
    ok: true,
    shareId: res.shareId,
    slug: res.slug,
    path: `/r/${res.slug}`,
  })
}
