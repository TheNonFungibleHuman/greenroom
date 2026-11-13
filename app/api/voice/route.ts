import { NextResponse } from 'next/server'
import { BufferError } from '@/lib/buffer'
import { loadBrand } from '@/lib/data'
import { describeVoice } from '@/lib/ai'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * Voice traits are measured on the server from the real posts. Only the sample
 * sentence is generated; if the model is unavailable the longest real post stands
 * in, and `source` says which happened.
 *
 * The declaration is assembled from the brief rather than generated: who the
 * account is, what it is for, and the words it will and will not use are things the
 * owner should be able to correct, so they are returned as editable values.
 */
export async function GET() {
  try {
    const brand = await loadBrand()
    const traits = await describeVoice(brand.posts.map((p) => p.text))
    const b = brand.brief

    return NextResponse.json({
      ...traits,
      posts: brand.posts.length,
      brief: b,
      declaration: {
        summary: b.summary,
        goal: b.goal,
        weAre: [b.kind.replace(/^a /, '').replace(/^an /, ''), ...b.subjects.slice(0, 3)],
        weArent: b.avoids,
        wordsUse: b.subjects,
        wordsAvoid: b.avoids,
      },
    })
  } catch (err) {
    if (err instanceof BufferError) {
      const status = err.code === 'TOKEN_EXPIRED' || err.code === 'UNAUTHORIZED' ? 401 : 502
      return NextResponse.json({ error: err.code, message: err.message }, { status })
    }
    return NextResponse.json(
      { error: 'UNEXPECTED', message: 'Greenroom could not read your writing.' },
      { status: 500 },
    )
  }
}
