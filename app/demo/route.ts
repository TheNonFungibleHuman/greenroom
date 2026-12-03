import { NextResponse, type NextRequest } from 'next/server'
import { patchSession } from '@/lib/session'

export const runtime = 'nodejs'

/**
 * The demo door. It writes a demo session and nothing else — no Buffer token, no
 * network. Every data function branches on `mode`, so this is the only place the
 * seeded brand is switched on.
 *
 * **POST only.** Entering the demo changes state, and Next prefetches `<Link>`s with a
 * GET — which used to have the side effect of replacing the whole session and wiping
 * the account type of a visitor who had already chosen one. A form submit keeps the
 * write behind a real click, and `patchSession` merges so nothing else is lost.
 */
export async function POST(req: NextRequest) {
  await patchSession({ mode: 'demo' })
  // 303 so the browser follows with a GET: whatever happens next must not re-post.
  return NextResponse.redirect(new URL('/who', req.url), 303)
}
