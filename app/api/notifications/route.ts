import { NextResponse } from 'next/server'
import { markNoticeRead, readNotices, sessionOrg } from '@/lib/notifs'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** The owner's own notes inbox. Nothing is returned without a real session. */
export async function GET() {
  const orgId = await sessionOrg()
  if (!orgId) return NextResponse.json({ notices: [], unread: 0 })
  const notices = await readNotices(orgId)
  return NextResponse.json({ notices, unread: notices.filter((n) => !n.read).length })
}

export async function POST(req: Request) {
  const orgId = await sessionOrg()
  if (!orgId) return NextResponse.json({ ok: false, reason: 'no-account' })

  const body = (await req.json().catch(() => ({}))) as { id?: string; all?: boolean }
  const notices = await readNotices(orgId)

  if (body.all) {
    const next = notices.map((n) => ({ ...n, read: true }))
    await Promise.all(next.map((n) => markNoticeRead(orgId, n.id)))
    return NextResponse.json({ ok: true, unread: 0 })
  }

  if (!body.id) return NextResponse.json({ ok: false, reason: 'missing-id' })
  const next = await markNoticeRead(orgId, body.id)
  return NextResponse.json({ ok: true, unread: next.filter((n) => !n.read).length })
}
