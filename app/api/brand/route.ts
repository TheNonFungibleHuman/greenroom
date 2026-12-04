import { NextResponse } from 'next/server'
import { BufferError } from '@/lib/buffer'
import { loadBrand } from '@/lib/data'
import { readOrgSlug, shareIdForOrg } from '@/lib/share-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * The read endpoint. It answers with the brand, or with the one thing the client
 * needs to do next — reconnect or wait — rather than a stack trace.
 *
 * It also says what this account's review link is. The link is one per organisation and
 * derived, so the week can always find it — it used to depend on the browser having
 * remembered the id from the last time somebody pressed Share, which meant a new browser
 * silently stopped watching for client notes.
 */
export async function GET() {
  try {
    const brand = await loadBrand()
    const shareId = brand.mode === 'real' && (brand.orgId || brand.orgName) ? shareIdForOrg(brand.orgId || brand.orgName) : null
    const shareSlug = brand.mode === 'real' && brand.orgId ? await readOrgSlug(brand.orgId).catch(() => null) : null
    return NextResponse.json({ ...brand, shareId, shareSlug })
  } catch (err) {
    if (err instanceof BufferError) {
      const status =
        err.code === 'TOKEN_EXPIRED' || err.code === 'UNAUTHORIZED' ? 401 : err.code === 'NOT_CONNECTED' ? 403 : 502
      return NextResponse.json(
        { error: err.code, message: err.message, ...(err.retryAt ? { retryAt: err.retryAt } : {}) },
        { status },
      )
    }
    return NextResponse.json(
      { error: 'UNEXPECTED', message: 'Something went wrong reading your Buffer account.' },
      { status: 500 },
    )
  }
}
