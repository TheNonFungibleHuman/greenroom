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
 * Real brand colours. These are deliberately outside the palette: a LinkedIn mark
 * in forest green reads as a mistake, not as a theme. `current` means the mark is
 * monochrome in the brand's own identity (X, Threads, TikTok) and should follow the
 * ink so it stays legible on a dark ground.
 */
const BRAND: Record<string, string> = {
  linkedin: '#0A66C2',
  twitter: 'current',
  x: 'current',
  instagram: 'linear-gradient(45deg, #F58529 0%, #DD2A7B 40%, #8134AF 70%, #515BD4 100%)',
  threads: 'current',
  bluesky: '#1185FE',
  facebook: '#1877F2',
  tiktok: 'current',
  mastodon: '#6364FF',
  youtube: '#FF0000',
  pinterest: '#E60023',
  googlebusiness: '#4285F4',
  google_business: '#4285F4',
  substack: '#FF6719',
}

export function brandColor(service: string | undefined | null): string {
  const key = (service ?? '').toLowerCase().replace(/[\s-]/g, '')
  return BRAND[key] ?? 'current'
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
