import { NextResponse } from 'next/server'
import { getSession, patchSession } from '@/lib/session'

export const runtime = 'nodejs'

/**
 * The redirect target. Buffer compares `redirect_uri` character for character at
 * both the authorize step and the token exchange, so the same env value is sent
 * both times — a mismatch is the commonest reason this flow fails.
 */
export async function GET(req: Request) {
  const url = new URL(req.url)
  const code = url.searchParams.get('code')
  const state = url.searchParams.get('state')
  const error = url.searchParams.get('error')

  const session = await getSession()

  if (error) {
    return NextResponse.redirect(
      new URL(`/who?error=${encodeURIComponent(error)}`, url.origin),
    )
  }

  if (!state || !session.oauth || state !== session.oauth.state) {
    // The documented cause is a session that did not survive between the two
    // requests. Say that rather than "invalid state", which tells nobody anything.
    return NextResponse.json(
      {
        error: 'invalid_state',
        message:
          'The session did not survive between starting and finishing the connection. Start again from the connect button.',
      },
      { status: 403 },
    )
  }

  const clientId = process.env.BUFFER_CLIENT_ID
  const clientSecret = process.env.BUFFER_CLIENT_SECRET
  const redirectUri = process.env.REDIRECT_URI
  if (!clientId || !clientSecret || !redirectUri) {
    return NextResponse.json({ error: 'OAuth environment is incomplete' }, { status: 500 })
  }

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: 'authorization_code',
    code: code ?? '',
    redirect_uri: redirectUri,
    code_verifier: session.oauth.verifier,
  })

  const res = await fetch('https://auth.buffer.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  })

  const tokens = (await res.json()) as {
    access_token?: string
    refresh_token?: string
    expires_in?: number
    error?: string
    error_description?: string
  }

  if (!res.ok || !tokens.access_token) {
    return NextResponse.json(
      {
        error: tokens.error ?? 'token_exchange_failed',
        message: tokens.error_description ?? 'Buffer did not return an access token.',
      },
      { status: 400 },
    )
  }

  await patchSession({
    mode: 'real',
    oauth: undefined,
    tokens: {
      access: tokens.access_token,
      refresh: tokens.refresh_token,
      // Store the moment it expires, not the duration, and keep a minute of margin
      // so a token cannot expire while a request is in flight.
      expiresAt: Date.now() + (tokens.expires_in ?? 3600) * 1000 - 60_000,
    },
  })

  return NextResponse.redirect(new URL('/who', url.origin))
}
