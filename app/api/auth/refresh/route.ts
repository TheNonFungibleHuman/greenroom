import { NextResponse } from 'next/server'
import { getSession, patchSession } from '@/lib/session'

export const runtime = 'nodejs'

/**
 * Refreshes the access token. This is the ONLY place a refresh happens.
 *
 * Refresh tokens are single-use and rotating: the response carries a new one and
 * invalidates the old. Reusing a spent token revokes the whole grant, so the new
 * token is saved before this handler returns anything.
 */
export async function GET(req: Request) {
  const url = new URL(req.url)
  const next = url.searchParams.get('next') ?? '/week'
  const session = await getSession()

  if (!session.tokens?.refresh) {
    return NextResponse.redirect(new URL('/api/auth/start', url.origin))
  }

  const clientId = process.env.BUFFER_CLIENT_ID
  const clientSecret = process.env.BUFFER_CLIENT_SECRET
  if (!clientId || !clientSecret) {
    return NextResponse.json({ error: 'OAuth environment is incomplete' }, { status: 500 })
  }

  const res = await fetch('https://auth.buffer.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: 'refresh_token',
      refresh_token: session.tokens.refresh,
    }),
  })

  const tokens = (await res.json()) as {
    access_token?: string
    refresh_token?: string
    expires_in?: number
  }

  if (!res.ok || !tokens.access_token) {
    // The grant is gone. Sending them back through consent is the only honest path.
    await patchSession({ tokens: undefined })
    return NextResponse.redirect(new URL('/api/auth/start', url.origin))
  }

  await patchSession({
    tokens: {
      access: tokens.access_token,
      refresh: tokens.refresh_token ?? session.tokens.refresh,
      expiresAt: Date.now() + (tokens.expires_in ?? 3600) * 1000 - 60_000,
    },
  })

  return NextResponse.redirect(new URL(next, url.origin))
}
