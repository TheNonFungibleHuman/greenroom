import { NextResponse } from 'next/server'
import { clearSession, getSession } from '@/lib/session'
import { forgetAccount } from '@/lib/accounts'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * Sign out, completely.
 *
 * Three things make a person "connected": the session cookie holding the Buffer tokens,
 * the record that this organisation has connected before, and the setup cached in the
 * browser. All three are cleared here, so signing up again after this starts a genuinely
 * new account rather than being pushed to sign in as a returning one.
 */
export async function GET(req: Request) {
  const url = new URL(req.url)

  try {
    const session = await getSession()
    if (session.orgId) await forgetAccount(session.orgId)
  } catch {
    /* no session, or the store is unreachable: the cookie still gets cleared */
  }

  await clearSession()
  return NextResponse.redirect(new URL('/', url.origin))
}
