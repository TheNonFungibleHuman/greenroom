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
 * The week puts it in a sidebar, so the same links render vertically there.
 */
const LINKS = [
  { label: 'Week', href: '/week', tour: 'nav-week' },
  { label: 'Calendar', href: '/calendar', tour: 'nav-calendar' },
  { label: 'Pillars', href: '/pillars', tour: 'nav-pillars' },
  { label: 'Account', href: '/profile', tour: 'nav-account' },
] as const

export default function WorkspaceNav({ vertical = false }: { vertical?: boolean }) {
  const pathname = usePathname()

  return (
    <div
      style={
        vertical
          ? { display: 'flex', flexDirection: 'column', gap: 2 }
          : { display: 'flex', alignItems: 'center', gap: 12, marginLeft: 20 }
      }
    >
      <nav
        style={vertical ? { display: 'flex', flexDirection: 'column', gap: 2 } : { display: 'flex', gap: 4 }}
        aria-label="Workspace"
      >
        {LINKS.map((n) => {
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
              style={
                vertical
                  ? {
                      fontSize: 14,
                      fontWeight: 500,
                      padding: '9px 12px',
                      borderRadius: 6,
                      color: current ? 'var(--ink)' : 'var(--ink-muted)',
                      background: current ? 'var(--surface)' : 'transparent',
                    }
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
              {n.label}
            </Link>
          )
        })}
      </nav>

      {/* The bell sits with the navigation because feedback is something you check,
          not a page you visit. */}
      <div style={{ marginTop: vertical ? 8 : 0, marginLeft: vertical ? 0 : 'auto' }}>
        <NotificationBell vertical={vertical} />
      </div>
    </div>
  )
}
