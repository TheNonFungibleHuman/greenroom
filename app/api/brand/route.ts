import { NextResponse } from 'next/server'
import { BufferError } from '@/lib/buffer'
import { loadBrand } from '@/lib/data'
import { getSession } from '@/lib/session'
import { readOrgSlug, shareIdForOrg } from '@/lib/share-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * The read endpoint. It answers with the brand, or with the one thing the client
 * needs to do next — reconnect or wait — rather than a stack trace.
 *
 * Reads the org's custom review slug in parallel with `loadBrand()` whenever the
 * session already carries `orgId`, avoiding an extra sequential R2 round-trip.
 */
export async function GET() {
  try {
    const session = await getSession().catch(() => null)
    const preOrgId = session?.mode === 'real' ? session.orgId : undefined
    const [brand, preSlug] = await Promise.all([
      loadBrand(),
      preOrgId ? readOrgSlug(preOrgId).catch(() => null) : Promise.resolve(null),
    ])
    const shareId =
      brand.mode === 'real' && (brand.orgId || brand.orgName) ? shareIdForOrg(brand.orgId || brand.orgName) : null
    const shareSlug =
      brand.mode === 'real' && brand.orgId
        ? brand.orgId === preOrgId
          ? preSlug
          : await readOrgSlug(brand.orgId).catch(() => null)
        : null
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
