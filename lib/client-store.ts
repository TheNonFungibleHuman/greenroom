'use client'

import type { Brand } from './data'
import { pillarsFor } from './seed'

const KEY = 'gr-brand'
/** A cached brand is a convenience, not an identity. Past this, ask the server again. */
const MAX_AGE_MS = 10 * 60 * 1000

/**
 * The brand is stashed in sessionStorage so moving between screens does not spend
 * another set of Buffer requests. It is cleared when a new read happens, and it
 * never holds a token — only what the screens render.
 */
export function saveBrand(brand: Brand) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ brand, at: Date.now() }))
  } catch {
    /* private mode or quota — the screens fall back to refetching */
  }
}

export function readBrand(): Brand | null {
  try {
    const raw = sessionStorage.getItem(KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { brand?: Brand; at?: number } | Brand
    // Older entries were stored as the brand itself.
    const brand = 'brand' in parsed && parsed.brand ? parsed.brand : (parsed as Brand)
    const at = 'at' in parsed && typeof parsed.at === 'number' ? parsed.at : 0
    if (!brand?.channels?.length) return null
    // An entry with no timestamp predates this check, so its age is unknown: refuse it.
    if (!at || Date.now() - at > MAX_AGE_MS) return null
    return brand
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

/**
 * The brand, from this tab's cache or straight from the server.
 *
 * Setup screens used to redirect to `/reading` whenever the cache was empty, so opening
 * `/schedule` or `/pillars` from a bookmark, a new tab or a shared machine threw the
 * person back to the start of setup. The cache is an optimisation; when it is missing the
 * answer is to ask, not to assume the account is new.
 */
export async function ensureBrand(): Promise<Brand | null> {
  const cached = readBrand()
  if (cached) return cached
  try {
    const res = await fetch('/api/brand', { cache: 'no-store' })
    if (!res.ok) return null
    const fresh = (await res.json()) as Brand
    saveBrand(fresh)
    return fresh
  } catch {
    return null
  }
}
