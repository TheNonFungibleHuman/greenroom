import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { clearSession, getSession } from '@/lib/session'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * Sign out, and nothing else.
 *
 * Ending the session is not the same as removing the account. The record that this
 * organisation has connected before stays, so signing in again is recognised as
 * returning rather than treated as a stranger. Deleting the account is a separate
 * action with its own route and its own warning.
 *
 * **POST only.** Signing out changes state, and a GET is supposed to be safe: a
 * prefetch, a link preview or a back button must not end somebody's session.
 */
export async function POST(req: Request) {
  const url = new URL(req.url)

  // Leaving is the one moment the server certainly knows who this browser is, and it
  // costs nothing to note it. Without this, a sign-in during a Buffer outage has no way
  // to learn the organisation (the read fails), so it would ask "client or personal?"
  // all over again — the question sign-out is supposed to make unnecessary.
  try {
    const session = await getSession()
    if (session.orgId && session.accountType) {
      const jar = await cookies()
      jar.set('gr-last-account', `${session.orgId}|${session.accountType}`, {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 120,
      })
    }
  } catch {
    /* a locked cookie jar only costs the shortcut */
  }

  await clearSession()
  // 303 so a follow-up is a GET, never a repeat of the POST.
  return NextResponse.redirect(new URL('/', url.origin), 303)
}
