import { NextResponse } from 'next/server'
import { refreshAccessToken } from '@/lib/buffer'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * Renews the access token.
 *
 * **POST only.** Refresh tokens are single-use and rotating, so a refresh is destructive:
 * spend one twice and the grant is revoked. As a GET it could be fired by a prefetch, a
 * link preview, or two tabs racing — any of which would silently end the connection.
 * Reading never renews; this is an action.
 *
 * The exchange itself lives in `lib/buffer`, because server-side requests need it too.
 */
export async function POST() {
  const ok = await refreshAccessToken()
  if (!ok) {
    // The grant is gone. The caller navigates to consent; nothing else here can fix it.
    return NextResponse.json({ ok: false, reauth: true }, { status: 401 })
  }
  return NextResponse.json({ ok: true })
}
