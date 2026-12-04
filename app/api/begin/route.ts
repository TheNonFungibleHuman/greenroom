import { NextResponse } from 'next/server'
import { getSession, patchSession } from '@/lib/session'
import { readAccount, rememberAccount } from '@/lib/accounts'

export const runtime = 'nodejs'

/**
 * Records the personal/client decision.
 *
 * **POST only, deliberately.** This used to be a GET reachable from `/who` and `/signup`,
 * which is wrong twice over: a GET is supposed to be safe, and Next prefetches links — so
 * a card could be "chosen" by a browser tidying up, and any URL that got followed re-filed
 * the workspace. Reading never writes. The screens that need this submit a form.
 *
 * Nothing is persisted unless the account is already connected: before OAuth we do not
 * know who this is, so the choice is a session note the callback reads on the way back.
 */
export async function POST(req: Request) {
  const url = new URL(req.url)
  const form = await req.formData().catch(() => null)
  const pick = (key: string): string | null =>
    (form?.get(key) as string | null) ?? url.searchParams.get(key)

  const as = pick('as')
  const intent = pick('intent')
  const next = pick('next') ?? '/reading'

  if (as && as !== 'personal' && as !== 'client') {
    return NextResponse.json({ error: 'as must be personal or client' }, { status: 400 })
  }
  if (as === null && intent !== 'signin') {
    // Sign up must know what it is signing up for before it connects; sign in does not
    // ask, because the answer is already on file.
    return NextResponse.json({ error: 'as must be personal or client' }, { status: 400 })
  }

  const session = await getSession()

  // Account types are locked once set for real accounts: never allow switching
  // an existing client account to personal (or vice versa) via /api/begin.
  if (as && session.mode === 'real') {
    const known = session.orgId ? await readAccount(session.orgId) : null
    const lockedType = known?.accountType ?? session.accountType
    if (lockedType && lockedType !== as) {
      return NextResponse.json(
        { error: 'Account type cannot be changed once set.' },
        { status: 403 },
      )
    }
  }

  await patchSession({
    ...(as ? { accountType: as as 'personal' | 'client' } : {}),
    ...(intent === 'signup' || intent === 'signin' ? { intent } : {}),
  })

  if (as && session.orgId) {
    const known = await readAccount(session.orgId)
    if (!known?.accountType) {
      await rememberAccount({
        orgId: session.orgId,
        orgName: session.orgName ?? known?.orgName ?? '',
        accountType: as as 'personal' | 'client',
      })
    }
  }

  // 303 so the browser follows with a GET: whatever happens next must not re-post.
  return NextResponse.redirect(new URL(next, url.origin), 303)
}
