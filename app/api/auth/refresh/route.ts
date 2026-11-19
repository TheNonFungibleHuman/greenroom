import { NextResponse } from 'next/server'
import { getSession, patchSession } from '@/lib/session'
import { refreshAccessToken } from '@/lib/buffer'

export const runtime = 'nodejs'

/**
 * Refreshes the access token and carries on.
 *
 * The exchange itself lives in `lib/buffer` (`refreshAccessToken`), because the server
 * side needs it too: an expired token used to make every write fail until the person
 * signed in again, and a redirect cannot help a request that is already running.
 */
export async function GET(req: Request) {
  const url = new URL(req.url)
  const next = url.searchParams.get('next') ?? '/week'
  const session = await getSession()

  if (!session.tokens?.refresh) {
    return NextResponse.redirect(new URL('/api/auth/start', url.origin))
  }

  if (!(await refreshAccessToken())) {
    // The grant is gone. Sending them back through consent is the only honest path.
    await patchSession({ tokens: undefined })
    return NextResponse.redirect(new URL('/api/auth/start', url.origin))
  }

  return NextResponse.redirect(new URL(next, url.origin))
}
