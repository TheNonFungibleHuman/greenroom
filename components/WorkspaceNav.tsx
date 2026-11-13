'use client'

import { usePathname } from 'next/navigation'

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
  { label: 'Week', href: '/week' },
  { label: 'Calendar', href: '/calendar' },
  { label: 'Pillars', href: '/pillars' },
  { label: 'Profile', href: '/profile' },
  { label: 'Settings', href: '/settings' },
] as const

export default function WorkspaceNav({ vertical = false }: { vertical?: boolean }) {
  const pathname = usePathname()

  return (
    <nav
      style={
        vertical
          ? { display: 'flex', flexDirection: 'column', gap: 2 }
          : { display: 'flex', gap: 4, marginLeft: 20 }
      }
      aria-label="Workspace"
    >
      {LINKS.map((n) => {
        const current = pathname === n.href
        return (
          <a
            key={n.href}
            href={n.href}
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
          </a>
        )
      })}
    </nav>
  )
}
