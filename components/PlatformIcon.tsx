import { brandColor, platform } from '@/lib/platforms'

export default function PlatformIcon({
  service,
  size = 14,
  style,
  brand = true,
}: {
  service: string | undefined | null
  size?: number
  style?: React.CSSProperties
  /** Set false where the mark should follow the surrounding ink instead. */
  brand?: boolean
}) {
  const meta = platform(service)
  if (!meta.icon) {
    return (
      <span
        aria-hidden
        style={{
          width: size,
          height: size,
          borderRadius: 3,
          background: 'var(--ink-subtle)',
          opacity: 0.5,
          display: 'inline-block',
          flex: '0 0 auto',
          ...style,
        }}
      />
    )
  }

  const colour = brand ? brandColor(service) : 'current'
  return (
    <span
      aria-hidden
      className="plat"
      style={{
        width: size,
        height: size,
        ['--u' as string]: `url(${meta.icon})`,
        // A brand colour overrides the ink; `current` leaves the mask following it.
        ...(colour !== 'current' ? { background: colour } : {}),
        ...style,
      }}
    />
  )
}
