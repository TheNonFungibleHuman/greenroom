'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import NotificationBell from './NotificationBell'

/**
 * One navigation for every screen in the workspace.
 *
 * Four pages had grown their own inline nav and drifted: the week had five links,
 * the calendar had three, the profile had a different four. A person who moved from
 * the calendar to the week could not reach their own settings from one of them.
 *
 * It wears two shapes: a row for a top bar, and the rail's vertical list. In the
 * 52px dock it drops the labels and leans on tooltips, but the same four routes
 * and the same `aria-current` stay underneath.
 */
const LINKS = [
  { label: 'Week', href: '/week', tour: 'nav-week' },
  { label: 'Calendar', href: '/calendar', tour: 'nav-calendar' },
  { label: 'Pillars', href: '/pillars', tour: 'nav-pillars' },
  { label: 'Account', href: '/profile', tour: 'nav-account' },
] as const

function Icon({ name }: { name: (typeof LINKS)[number]['href'] }) {
  const common = {
    width: 18,
    height: 18,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.6,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  }

  if (name === '/week') {
    // The running order: rows with a leading node, which is what the week is.
    return (
      <svg {...common}>
        <path d="M7.5 6.5h13M7.5 12h13M7.5 17.5h13" />
        <circle cx="3.6" cy="6.5" r="1.1" fill="currentColor" stroke="none" />
        <circle cx="3.6" cy="12" r="1.1" fill="currentColor" stroke="none" />
        <circle cx="3.6" cy="17.5" r="1.1" fill="currentColor" stroke="none" />
      </svg>
    )
  }

  if (name === '/calendar') {
    return (
      <svg {...common}>
        <rect x="3" y="4.5" width="18" height="16" rx="3" />
        <path d="M3 9.5h18M8 2.5v4M16 2.5v4" />
        <path d="M7.5 13.2h1.4M11.3 13.2h1.4M15.1 13.2h1.4M7.5 16.6h1.4M11.3 16.6h1.4M15.1 16.6h1.4" />
      </svg>
    )
  }

  if (name === '/pillars') {
    // Three columns of different heights: the content pillars.
    return (
      <svg {...common}>
        <path d="M4.5 20V9M12 20V4M19.5 20v-7" />
        <path d="M2.5 20h19" />
      </svg>
    )
  }

  return (
    <svg {...common}>
      <circle cx="12" cy="8" r="3.4" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </svg>
  )
}

export default function WorkspaceNav({
  vertical = false,
  dock = false,
  withBell = true,
}: {
  vertical?: boolean
  dock?: boolean
  withBell?: boolean
}) {
  const pathname = usePathname()

  const links = LINKS.map((n) => {
    const current = pathname === n.href
    return (
      <Link
        key={n.href}
        href={n.href}
        data-tour={n.tour}
        // A plain <a> throws the whole document away, so every trip between Week
        // and Calendar re-downloaded the app and re-read the brand. Link keeps the
        // shell mounted and swaps only what changed, which is the difference
        // between changing screens and changing gears.
        prefetch
        aria-current={current ? 'page' : undefined}
        aria-label={dock ? n.label : undefined}
        data-tip={dock ? n.label : undefined}
        className={vertical ? `gr-rail-link${dock ? ' gr-tip' : ''}` : undefined}
        style={
          vertical
            ? undefined
            : {
                fontSize: 12.5,
                fontWeight: 600,
                padding: '6px 12px',
                borderRadius: 100,
                color: current ? 'var(--accent-ink)' : 'var(--ink-muted)',
                background: current ? 'var(--accent)' : 'transparent',
              }
        }
      >
        {vertical && <Icon name={n.href} />}
        {vertical && !dock ? <span className="gr-rail-label">{n.label}</span> : null}
        {!vertical ? n.label : null}
      </Link>
    )
  })

  const bell = withBell ? (
    <div style={{ marginTop: vertical ? 8 : 0, marginLeft: vertical ? 0 : 'auto' }}>
      <NotificationBell vertical={vertical} dock={dock} />
    </div>
  ) : null

  if (vertical) {
    return (
      <>
        <nav className="gr-rail-dock" aria-label="Workspace">
          {links}
        </nav>
        {bell}
      </>
    )
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginLeft: 20 }}>
      <nav style={{ display: 'flex', gap: 4 }} aria-label="Workspace">
        {links}
      </nav>
      {bell}
    </div>
  )
}
