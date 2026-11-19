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

  // Switching after connecting is a decision about the account, not about this browser.
  // It used to live only in the session, so the next sign-in restored the old type and
  // the switch quietly undid itself. /who runs before connecting and has no org yet, so
  // this only fires for a signed-in account — which is exactly the case that persists.
  if (as && session.orgId) {
    const known = await readAccount(session.orgId)
    await rememberAccount({
      orgId: session.orgId,
      orgName: session.orgName ?? known?.orgName ?? '',
      accountType: as as 'personal' | 'client',
    })
  }

  return NextResponse.redirect(new URL(next, url.origin))
}
