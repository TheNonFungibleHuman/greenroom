import { NextResponse } from 'next/server'
import { clearSession, getSession } from '@/lib/session'
import { forgetAccount } from '@/lib/accounts'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * Delete the account: the one action that makes this Buffer organisation new again.
 *
 * It ends the session and removes the "has connected before" record, so signing up
 * afterwards is a first connection rather than a returning one. The browser's cached
 * setup is cleared by the caller, because only the caller can reach localStorage.
 *
 * This does not touch anything in the person's Buffer account. Drafts and posts they
 * made stay theirs; Greenroom only forgets that it has seen them.
 */
export async function POST(req: Request) {
  const url = new URL(req.url)

  try {
    const session = await getSession()
    if (session.orgId) await forgetAccount(session.orgId)
  } catch {
    /* no session, or the store is unreachable: the cookie still gets cleared */
  }

  await clearSession()
  return NextResponse.json({ ok: true, redirect: new URL('/', url.origin).toString() })
}
