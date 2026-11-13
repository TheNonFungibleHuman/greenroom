import { platform } from '@/lib/platforms'

export default function PlatformIcon({
  service,
  size = 14,
  style,
}: {
  service: string | undefined | null
  size?: number
  style?: React.CSSProperties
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
  return (
    <span
      aria-hidden
      className="plat"
      style={{
        width: size,
        height: size,
        ['--u' as string]: `url(${meta.icon})`,
        ...style,
      }}
    />
  )
}
