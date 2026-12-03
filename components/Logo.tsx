/**
 * The Greenroom mark: a doorway with the cue light above it.
 *
 * It is the whole product in one shape — the room you wait in, and the light that
 * tells you whether you are cleared. Drawn as a path rather than shipped as an
 * image so it inherits `currentColor` and survives all four themes.
 *
 * The halo is a second, very faint circle rather than a blur filter: a filter
 * smears the 2.5px stroke at rail scale, while a flat halo stays crisp at 20px.
 */
export default function Logo({
  size = 28,
  withWordmark = false,
  wordmarkSize = 21,
}: {
  size?: number
  withWordmark?: boolean
  wordmarkSize?: number
}) {
  const mark = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      focusable="false"
      style={{ display: 'block', flex: '0 0 auto' }}
    >
      <path
        d="M6 25V17a8 8 0 0 1 16 0v8"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx="14" cy="4.4" r="4.6" fill="var(--accent)" opacity="0.16" />
      <circle cx="14" cy="4.4" r="2.5" fill="var(--accent)" />
    </svg>
  )

  if (!withWordmark) {
    return (
      <span
        role="img"
        aria-label="Greenroom"
        style={{ display: 'inline-flex', color: 'var(--ink)' }}
      >
        {mark}
      </span>
    )
  }

  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9, color: 'var(--ink)' }}>
      {mark}
      <span
        className="gr-wordmark"
        style={{
          fontSize: wordmarkSize,
          fontWeight: 700,
          letterSpacing: '-0.035em',
          lineHeight: 1,
        }}
      >
        Greenroom
      </span>
    </span>
  )
}
