import { NextResponse } from 'next/server'
import { setSession } from '@/lib/session'

export const runtime = 'nodejs'

/**
 * The demo door. It writes a demo session and nothing else — no Buffer token, no
 * network. Every data function branches on `mode`, so this is the only place the
 * seeded brand is switched on.
 */
export async function GET(req: Request) {
  const url = new URL(req.url)
  await setSession({ mode: 'demo' })
  return NextResponse.redirect(new URL('/who', url.origin))
}
