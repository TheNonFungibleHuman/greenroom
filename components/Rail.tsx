'use client'

import Logo from '@/components/Logo'
import WorkspaceNav from '@/components/WorkspaceNav'
import ThemeSwitcher from '@/components/ThemeSwitcher'
import { readOwnerName } from '@/components/OwnerNameField'
import { useEffect, useState } from 'react'
import type { Brand } from '@/lib/data'

/**
 * The workspace rail.
 *
 * Week and Calendar share it so moving between them does not feel like moving
 * between two products. It collapses to a slim strip: on a wide screen the nav is
 * worth the space, on a narrow one the calendar is.
 */
export default function Rail({
  brand,
  collapsed,
  onToggle,
}: {
  brand: Brand | null
  collapsed: boolean
  onToggle: () => void
}) {
  // Buffer's organisation name is "My Organization" by default, which is not a person.
  // What they typed in Account wins; a real organisation name is the fallback.
  const [ownerName, setOwnerName] = useState('')
  useEffect(() => {
    const typed = readOwnerName()
    const fallback =
      brand?.ownerName && !/^my organi[sz]ation$/i.test(brand.ownerName) ? brand.ownerName : ''
    setOwnerName(typed || fallback)
  }, [brand])

  return (
    <aside
      style={{
        borderRight: '1px solid var(--line)',
        padding: collapsed ? '26px 10px' : '26px 18px',
        display: 'flex',
        flexDirection: 'column',
        gap: 22,
        overflow: 'hidden',
        transition: 'padding 220ms ease',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
        {collapsed ? <Logo size={22} /> : <Logo withWordmark size={22} wordmarkSize={17} />}
        <button
          onClick={onToggle}
          aria-label={collapsed ? 'Show the navigation' : 'Hide the navigation'}
          aria-expanded={!collapsed}
          title={collapsed ? 'Show the navigation' : 'Hide the navigation'}
          style={{
            marginLeft: 'auto',
            background: 'none',
            border: 0,
            color: 'var(--ink-subtle)',
            fontSize: 13,
            lineHeight: 1,
            padding: '2px 4px',
            flex: '0 0 auto',
          }}
        >
          {collapsed ? '»' : '«'}
        </button>
      </div>

      {!collapsed && (
        <>
          <WorkspaceNav vertical />
          <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <ThemeSwitcher compact />
            <div style={{ fontSize: 12, color: 'var(--ink-subtle)', lineHeight: 1.5 }}>
              {ownerName ? `${ownerName}'s account` : 'Your account'}
              <br />
              {brand?.accountType === 'client' ? 'Client work' : 'Personal'}
            </div>
          </div>
        </>
      )}
    </aside>
  )
}
