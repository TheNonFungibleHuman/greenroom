import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { getSession, patchSession } from '@/lib/session'
import { lookupAccount, rememberAccount } from '@/lib/accounts'
import { saveOrgTokens } from '@/lib/token-store'
import { readOrg } from '@/lib/data'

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

  // Who did we just connect? The organisation is only knowable now, which is why the
  // "you have been here before" check happens on the way back rather than before the
  // redirect.
  //
  // Ask for the organisation alone. Reading the whole brand here meant a failed channel
  // or post read (or a throttled Buffer) left the org unknown, and a returning person
  // was then sent through setup as though they had never connected. One retry covers a
  // single dropped request without making the callback slow in the normal case.
  let orgId = session.orgId
  let orgName = session.orgName
  for (let attempt = 0; attempt < 2; attempt++) {
    const org = await readOrg()
    if (org) {
      orgId = org.orgId
      orgName = org.orgName
      break
    }
    if (attempt === 0) await new Promise((r) => setTimeout(r, 400))
  }

  // Buffer refused the read — quota, or an outage. We still know who this browser last
  // signed in as, and that is enough not to ask the same question twice. The hint is
  // only ever consulted when Buffer tells us nothing, and it is cleared when the account
  // is deleted, so it cannot outlive the thing it describes.
  const jar = await cookies()
  const hint = jar.get('gr-last-account')?.value ?? ''
  const [hintOrg, hintTypeRaw] = hint.split('|')
  const hintType = hintTypeRaw === 'personal' || hintTypeRaw === 'client' ? hintTypeRaw : undefined
  const reusedHint = !orgId && !!hintOrg
  if (reusedHint) orgId = hintOrg

  // Three outcomes, not two: found, genuinely absent, or the store could not be asked.
  const lookup = orgId ? await lookupAccount(orgId) : ({ state: 'missing' } as const)
  const existing = lookup.state === 'found' ? lookup.record : null
  const unreadable = lookup.state === 'unavailable'

  /**
   * What this account already is, wins.
   *
   * This used to read `session.accountType` first, and that choice is made *before*
   * Buffer tells us who they are — on /who, where "Just me" is preselected. So a
   * returning client account that passed through that screen came back personal, and
   * the line below wrote the new value over the record: the mistake became permanent.
   *
   * A returning account has already answered this question. Changing it is a decision
   * made after connecting, which /api/begin persists. Connecting is not the moment to
   * silently re-answer it.
   */
  const knownType =
    existing?.accountType ??
    // A choice made on /who only counts when there is no record to contradict it — and
    // when we are sure there is no record, rather than merely unable to read one.
    (unreadable ? undefined : session.accountType) ??
    (reusedHint ? hintType : undefined)

  if (session.intent === 'signup' && existing) {
    // Signing up twice is not an error worth a dead end: send them where they meant to go.
    return NextResponse.redirect(new URL('/signin?error=already', url.origin))
  }

  if (orgId) {
    const accountType = knownType
    // Refresh an existing record, or create one for an account we are sure is new.
    // When the store could not be asked, write nothing: a dropped request must not be
    // read as "never been here" and file them under a click made before we knew who
    // they were. That is the mistake this file is recovering from.
    if (accountType && (existing || !unreadable)) {
      await rememberAccount({ orgId, orgName: orgName ?? '', accountType })
    }
  }

  // Sign in restores the account type from the record, so a returning person is not
  // asked a question they already answered.
  const accountType = knownType
  if (accountType) {
    await patchSession({ accountType })
    // Remember it for this browser, so a later sign-in during a Buffer outage still
    // knows who it is talking to.
    if (orgId) {
      try {
        jar.set('gr-last-account', `${orgId}|${accountType}`, {
          httpOnly: true,
          sameSite: 'lax',
          path: '/',
          maxAge: 60 * 60 * 24 * 120,
        })
      } catch {
        /* a locked cookie jar only costs the shortcut */
      }
    }
    // Record the organisation as well. Everything that writes to Buffer checks
    // `session.orgId` to decide whether this request may touch the real account, and it
    // was never being set — so a client's note or approval was quietly downgraded to
    // "simulated" on an account that was fully connected.
    if (orgId) {
      await patchSession({ orgId, ...(orgName ? { orgName } : {}) })
      await saveOrgTokens(orgId, {
        access: tokens.access_token,
        refresh: tokens.refresh_token,
        expiresAt: Date.now() + (tokens.expires_in ?? 3600) * 1000 - 60_000,
      }).catch(() => false)
    }
    // A returning account lands on the calendar. It has already read its own
    // description, chosen its pillars and set its schedule, so sending it back through
    // /reading and /voice would be asking it to do all of that again. A new sign up
    // still gets the read-through, because it has never seen its account described.
    return NextResponse.redirect(new URL(existing ? '/week' : '/reading', url.origin))
  }

  return NextResponse.redirect(new URL('/who', url.origin))
}
