import { NextResponse } from 'next/server'
import { getSession } from '@/lib/session'
import { loadJson, storeJson } from '@/lib/share-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * The agent's conversation, kept per week.
 *
 * It used to live only in component state, so every reload started the week again as a
 * blank greeting — the plan you had just argued your way to was gone. A week is its own
 * conversation, so a week is what the conversation is filed under.
 *
 * The organisation comes from the session, not from a brand read: this is called on
 * every edit to the thread, and it must not cost a Buffer request.
 */
const pathFor = (orgId: string, offset: number) => `threads/${encodeURIComponent(orgId)}/${offset}.json`

export async function GET(req: Request) {
  const offset = Number(new URL(req.url).searchParams.get('offset') ?? 0)
  const session = await getSession()
  if (session.mode !== 'real' || !session.orgId) return NextResponse.json({ messages: [] })

  const stored = await loadJson<{ messages: unknown[] }>(pathFor(session.orgId, offset)).catch(() => null)
  return NextResponse.json({ messages: stored?.messages ?? [] })
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { offset?: number; messages?: unknown[] }
  const offset = Number(body.offset ?? 0)
  const messages = Array.isArray(body.messages) ? body.messages.slice(-80) : []

  const session = await getSession()
  if (session.mode !== 'real' || !session.orgId) return NextResponse.json({ ok: false })

  const saved = await storeJson(pathFor(session.orgId, offset), { messages }).catch(() => false)
  return NextResponse.json({ ok: saved })
}
