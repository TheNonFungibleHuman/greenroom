import { NextResponse } from 'next/server'
import { getPosts } from '@/lib/buffer'
import { deletePostById } from '@/lib/writes'
import { sessionOrg } from '@/lib/notifs'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * TEMPORARY. Removes the drafts this session's testing left in the owner's Buffer account.
 *
 * It matches on exact text prefixes rather than accepting ids, so it cannot delete
 * anything a person actually wrote. Remove this file once the drafts are gone.
 */
const PREFIXES = [
  'Testing the review loop end to end',
  'Probe: does Buffer accept a draft',
  'Second probe, ignored.',
  'NOTE TEST post from Greenroom',
  'Personal schedule test.',
  'Deep link check.',
]

async function matches() {
  const orgId = await sessionOrg()
  if (!orgId) return null
  // No status filter: the test drafts may be channel-less content items, which do not
  // show up under `status: draft`, so look at everything and match on the text.
  const page = await getPosts(orgId, { first: 100 })
  return page.edges
    .map((e) => e.node)
    .filter((p) => PREFIXES.some((prefix) => (p.text ?? '').startsWith(prefix)))
}

export async function GET() {
  const list = await matches()
  if (!list) return NextResponse.json({ error: 'no session' }, { status: 401 })
  return NextResponse.json({
    count: list.length,
    items: list.map((p) => ({ id: p.id, status: p.status, text: (p.text ?? '').slice(0, 50) })),
  })
}

export async function POST() {
  const list = await matches()
  if (!list) return NextResponse.json({ error: 'no session' }, { status: 401 })

  const results: Array<{ id: string; ok: boolean; message?: string }> = []
  for (const p of list) {
    const res = await deletePostById(p.id)
    results.push({ id: p.id, ok: res.ok, ...(res.ok ? {} : { message: res.message }) })
  }
  return NextResponse.json({ deleted: results.filter((r) => r.ok).length, results })
}
