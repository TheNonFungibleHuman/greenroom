import { NextResponse } from 'next/server'

export const runtime = 'nodejs'

/**
 * The URI registered with Buffer is `/callback`; the handler is at `/api/auth/callback`.
 *
 * Buffer sends the code to whichever URI the app registered, and it must match exactly,
 * so the registered URI is the one that has to work. Rather than ask for the app's
 * redirect to be changed, this forwards every parameter — including `error` and
 * `error_description`, so a failure is reported by the real handler rather than as a
 * dead end here.
 */
export async function GET(req: Request) {
  const incoming = new URL(req.url)
  const target = new URL('/api/auth/callback', incoming.origin)
  incoming.searchParams.forEach((value, key) => target.searchParams.set(key, value))
  return NextResponse.redirect(target)
}
