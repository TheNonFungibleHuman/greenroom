import { NextResponse } from 'next/server'
import { patchSession } from '@/lib/session'

export const runtime = 'nodejs'

/** Records the personal/client decision and moves on. */
export async function GET(req: Request) {
  const url = new URL(req.url)
  const as = url.searchParams.get('as')
  const intentParam = url.searchParams.get('intent')
  const next = url.searchParams.get('next') ?? '/reading'

  if (as && as !== 'personal' && as !== 'client') {
    return NextResponse.json({ error: 'as must be personal or client' }, { status: 400 })
  }
  if (as === null && intentParam !== 'signin') {
    // Sign up must know what it is signing up for before it connects; sign in does not
    // ask, because the answer is already on file.
    return NextResponse.json({ error: 'as must be personal or client' }, { status: 400 })
  }

  await patchSession({
    ...(as ? { accountType: as as 'personal' | 'client' } : {}),
    ...(intentParam === 'signup' || intentParam === 'signin' ? { intent: intentParam } : {}),
  })
  return NextResponse.redirect(new URL(next, url.origin))
}
