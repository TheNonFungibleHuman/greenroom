import { NextResponse } from 'next/server'
import { patchSession } from '@/lib/session'

export const runtime = 'nodejs'

/** Records the personal/client decision and moves on. */
export async function GET(req: Request) {
  const url = new URL(req.url)
  const as = url.searchParams.get('as')
  if (as !== 'personal' && as !== 'client') {
    return NextResponse.json({ error: 'as must be personal or client' }, { status: 400 })
  }
  await patchSession({ accountType: as })
  return NextResponse.redirect(new URL('/reading', url.origin))
}
