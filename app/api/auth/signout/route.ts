import { NextResponse } from 'next/server'
import { clearSession } from '@/lib/session'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * Sign out, and nothing else.
 *
 * Ending the session is not the same as removing the account. The record that this
 * organisation has connected before stays, so signing in again is recognised as
 * returning rather than treated as a stranger. Deleting the account is a separate
 * action with its own route and its own warning.
 */
export async function GET(req: Request) {
  const url = new URL(req.url)
  await clearSession()
  return NextResponse.redirect(new URL('/', url.origin))
}
