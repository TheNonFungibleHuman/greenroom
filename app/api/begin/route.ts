import { NextResponse } from 'next/server'
import { getSession, patchSession } from '@/lib/session'
import { readAccount, rememberAccount } from '@/lib/accounts'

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

  const session = await getSession()

  await patchSession({
    ...(as ? { accountType: as as 'personal' | 'client' } : {}),
    ...(intentParam === 'signup' || intentParam === 'signin' ? { intent: intentParam } : {}),
  })

  /**
   * Moving a *connected* account between personal and client is a decision about the
   * account, so it belongs on the account — but it is not done from a URL.
   *
   * This used to persist here, and a GET is not a decision: any link, any redirect, any
   * scripted navigation could re-file somebody's workspace and it would stick for every
   * future sign-in. That is how this account ended up personal. Only `POST` changes it
   * now; `GET` is the pre-connect choice, which the callback reads from the session.
   */
  if (as && session.orgId && req.method === 'POST') {
    const known = await readAccount(session.orgId)
    await rememberAccount({
      orgId: session.orgId,
      orgName: session.orgName ?? known?.orgName ?? '',
      accountType: as as 'personal' | 'client',
    })
  }

  if (req.method === 'POST') return NextResponse.json({ ok: true, accountType: as ?? session.accountType })
  return NextResponse.redirect(new URL(next, url.origin))
}

/** Changes what a connected account is. Deliberate, and only from Account. */
export async function POST(req: Request) {
  return GET(req)
}
