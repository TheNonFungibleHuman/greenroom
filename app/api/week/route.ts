import { NextResponse } from 'next/server'
import { loadJson, storeJson } from '@/lib/share-store'
import { readOrg } from '@/lib/data'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * The week, kept on the server.
 *
 * It used to live only in `localStorage`, which meant the plan survived a reload and a
 * sign-out but nothing else: another browser, another device, or a cleared cache and the
 * week was gone, even though the account was right there. The drafts are the product's
 * work in progress, so they belong to the account rather than to one browser profile.
 *
 * The local copy stays as well. It makes the page instant on the way in and keeps the
 * week usable when this route cannot answer; the server is the copy that travels.
 */
export type SavedWeek = {
  drafts: unknown[]
  sent: string[]
  items: Record<string, string>
  /** Draft ids already promoted to Buffer — the guard against scheduling one twice. */
  promoted?: string[]
  /** Draft id to the Buffer post it became, so a post deleted there can be noticed. */
  bufferPosts?: Record<string, string>
  savedAt: string
}

const key = (orgId: string, offset: number) => `weeks/${encodeURIComponent(orgId)}/${offset}.json`

/** The organisation behind this session, or null when there is nothing to save against. */
async function org(): Promise<string | null> {
  const found = await readOrg()
  return found?.orgId ?? null
}

export async function GET(req: Request) {
  const url = new URL(req.url)
  const offset = Number(url.searchParams.get('offset') ?? '0')
  if (!Number.isFinite(offset) || offset < 0) {
    return NextResponse.json({ error: 'offset must be a week number' }, { status: 400 })
  }

  const orgId = await org()
  // No real session (demo, or signed out): there is nothing stored to return. A caller
  // treats this as "no copy yet" rather than as an error.
  if (!orgId) return NextResponse.json({ week: null })

  const week = await loadJson<SavedWeek>(key(orgId, offset))
  return NextResponse.json({ week: week ?? null })
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    offset?: number
    drafts?: unknown[]
    sent?: string[]
    items?: Record<string, string>
    promoted?: string[]
    bufferPosts?: Record<string, string>
  }

  const offset = Number(body.offset ?? 0)
  if (!Number.isFinite(offset) || offset < 0) {
    return NextResponse.json({ error: 'offset must be a week number' }, { status: 400 })
  }

  const orgId = await org()
  if (!orgId) {
    // Demo and signed-out callers keep working from localStorage alone.
    return NextResponse.json({ saved: false, reason: 'no-account' })
  }

  const week: SavedWeek = {
    drafts: Array.isArray(body.drafts) ? body.drafts : [],
    sent: Array.isArray(body.sent) ? body.sent : [],
    items: body.items && typeof body.items === 'object' ? body.items : {},
    promoted: Array.isArray(body.promoted) ? body.promoted : [],
    bufferPosts: body.bufferPosts && typeof body.bufferPosts === 'object' ? body.bufferPosts : {},
    savedAt: new Date().toISOString(),
  }

  const saved = await storeJson(key(orgId, offset), week)
  return NextResponse.json({ saved, savedAt: week.savedAt })
}
