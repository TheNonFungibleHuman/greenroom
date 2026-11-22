import { NextResponse } from 'next/server'
import { createHash, randomBytes } from 'crypto'
import { base64url, patchSession } from '@/lib/session'

export const runtime = 'nodejs'

/**
 * Buffer's OAuth authorize step, with PKCE. PKCE is required for every client,
 * including confidential ones, so the verifier is generated here and kept in the
 * encrypted session — it never touches the browser.
 */
export async function GET(_req: Request) {
  const clientId = process.env.BUFFER_CLIENT_ID
  const redirectUri = process.env.REDIRECT_URI
  if (!clientId || !redirectUri) {
    return NextResponse.json(
      { error: 'BUFFER_CLIENT_ID and REDIRECT_URI must be set' },
      { status: 500 },
    )
  }

  const verifier = base64url(randomBytes(32))
  const challenge = base64url(createHash('sha256').update(verifier).digest())
  const state = base64url(randomBytes(16))

  await patchSession({ mode: 'real', oauth: { verifier, state }, tokens: undefined })

  const url = new URL('https://auth.buffer.com/auth')
  url.searchParams.set('client_id', clientId)
  url.searchParams.set('redirect_uri', redirectUri)
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('scope', 'account:read posts:read posts:write notes:read notes:write offline_access')
  url.searchParams.set('state', state)
  url.searchParams.set('code_challenge', challenge)
  url.searchParams.set('code_challenge_method', 'S256')
  url.searchParams.set('prompt', 'consent')

  return NextResponse.redirect(url.toString())
}
