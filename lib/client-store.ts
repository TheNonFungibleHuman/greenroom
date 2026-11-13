'use client'

import type { Brand } from './data'
import { pillarsFor } from './seed'

const KEY = 'gr-brand'

/**
 * The brand is stashed in sessionStorage so moving between screens does not spend
 * another set of Buffer requests. It is cleared when a new read happens, and it
 * never holds a token — only what the screens render.
 */
export function saveBrand(brand: Brand) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(brand))
  } catch {
    /* private mode or quota — the screens fall back to refetching */
  }
}

export function readBrand(): Brand | null {
  try {
    const raw = sessionStorage.getItem(KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Brand
    if (!parsed?.channels?.length) return null
    return parsed
  } catch {
    return null
  }
}

export function clearBrand() {
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    /* ignore */
  }
}

export type MixSlice = { pillar: string; count: number; pct: number }

/**
 * Recomputes the pillar split from the posts, so it can never drift from them.
 *
 * A pillar with no posts is not part of the account's mix — listing it with a zero
 * was how "Personal" turned up on an account that had never written one. Missing
 * pillars are offered as suggestions instead.
 */
export function mixOf(brand: Brand): MixSlice[] {
  const total = brand.posts.length || 1
  return pillarsFor(brand.accountType)
    .map((pillar) => {
      const count = brand.posts.filter((p) => p.pillar === pillar).length
      return { pillar, count, pct: Math.round((count / total) * 100) }
    })
    .filter((m) => m.count > 0)
}

/** Pillars this account is allowed but has never written. */
export function suggestedPillars(brand: Brand): string[] {
  return pillarsFor(brand.accountType).filter(
    (pillar) => !brand.posts.some((p) => p.pillar === pillar),
  )
}
