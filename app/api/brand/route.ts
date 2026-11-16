import { NextResponse } from 'next/server'
import { BufferError } from '@/lib/buffer'
import { loadBrand } from '@/lib/data'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * The read endpoint. It answers with the brand, or with the one thing the client
 * needs to do next — reconnect or wait — rather than a stack trace.
 */
export async function GET() {
  try {
    const brand = await loadBrand()
    return NextResponse.json(brand)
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
