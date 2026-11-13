export type Service =
  | 'linkedin'
  | 'twitter'
  | 'instagram'
  | 'threads'
  | 'bluesky'
  | 'facebook'
  | 'tiktok'
  | 'mastodon'
  | 'youtube'
  | 'pinterest'
  | 'googlebusiness'
  | 'substack'

type PlatformMeta = { label: string; icon: string | null }

/**
 * Buffer reports a channel's platform in `service`. The spellings vary by era of
 * the API, so every alias lands on one entry rather than a lookup that misses.
 */
const META: Record<string, PlatformMeta> = {
  linkedin: { label: 'LinkedIn', icon: '/icons/linkedin.svg' },
  twitter: { label: 'X', icon: '/icons/x.svg' },
  x: { label: 'X', icon: '/icons/x.svg' },
  instagram: { label: 'Instagram', icon: '/icons/instagram.svg' },
  threads: { label: 'Threads', icon: '/icons/threads.svg' },
  bluesky: { label: 'Bluesky', icon: '/icons/bluesky.svg' },
  facebook: { label: 'Facebook', icon: '/icons/facebook.svg' },
  tiktok: { label: 'TikTok', icon: '/icons/tiktok.svg' },
  mastodon: { label: 'Mastodon', icon: null },
  youtube: { label: 'YouTube', icon: null },
  pinterest: { label: 'Pinterest', icon: null },
  googlebusiness: { label: 'Google Business', icon: null },
  google_business: { label: 'Google Business', icon: null },
  substack: { label: 'Substack', icon: null },
}

export function platform(service: string | undefined | null): PlatformMeta {
  const key = (service ?? '').toLowerCase().replace(/[\s-]/g, '')
  return META[key] ?? { label: service ? titleCase(service) : 'Channel', icon: null }
}

function titleCase(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

/**
 * The documented character limits, used only when `Query.configuration` cannot be
 * read. The live rules always win; this is the honest fallback, not the source.
 */
export const FALLBACK_LIMITS: Record<string, number> = {
  linkedin: 3000,
  twitter: 280,
  instagram: 2196,
  threads: 500,
  bluesky: 300,
  facebook: 5000,
  tiktok: 2200,
  mastodon: 500,
  youtube: 5000,
  pinterest: 500,
  googlebusiness: 4000,
  substack: 10000,
}

export function fallbackLimit(service: string | undefined | null): number {
  const key = (service ?? '').toLowerCase().replace(/[\s-]/g, '')
  return FALLBACK_LIMITS[key] ?? 2200
}

/**
 * Buffer counts most networks in UTF-16 code units, so a bold letter and an emoji
 * each cost two. Counting by code unit — not by grapheme — is what makes this agree
 * with the API instead of quietly disagreeing.
 */
export function countChars(text: string): number {
  return text.length
}
