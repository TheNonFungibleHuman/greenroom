'use client'

import { useEffect, useState } from 'react'
import Logo from '@/components/Logo'
import Rail, { RAIL_COLLAPSED_KEY, readRailCollapsed } from '@/components/Rail'
import ThemeSwitcher from '@/components/ThemeSwitcher'
import { readBrand } from '@/lib/client-store'
import type { Brand } from '@/lib/data'

function writeRailCollapsed(collapsed: boolean) {
  try {
    localStorage.setItem(RAIL_COLLAPSED_KEY, collapsed ? '1' : '0')
  } catch {
    /* applies for this visit */
  }
}

/**
 * The shell the setup screens wear.
 *
 * The voice and pillars screens are part of first-run, so they carry "Step 1 of 3"
 * and no navigation — right for someone going through setup once. But the workspace
 * links to them too, and there a first-time-user header with no rail reads as a
 * different product. Same screen, two contexts: setup gets the step chrome, the
 * workspace gets the rail.
 *
 * The switch is `gr-onboarded`, set the first time the week opens, because that is
 * the moment setup is actually over.
 *
 * The frame is fluid rather than fixed: `min(100%, 720px)` plus clamp padding is
 * what keeps a 390px phone from clipping the right edge of a 760px column.
 */
export default function StepShell({
  step,
  width = 760,
  children,
}: {
  step: string
  width?: number
  children: React.ReactNode
}) {
  // Start as onboarding so the server and the first paint agree; the effect settles it.
  const [inWorkspace, setInWorkspace] = useState(false)
  const [brand, setBrand] = useState<Brand | null>(null)
  const [railCollapsed, setRailCollapsed] = useState(true)
  const [railReady, setRailReady] = useState(false)

  useEffect(() => {
    try {
      setInWorkspace(localStorage.getItem('gr-onboarded') === '1')
    } catch {
      /* no storage: treat it as first run */
    }
    setRailCollapsed(readRailCollapsed())
    setBrand(readBrand())
    const raf = window.requestAnimationFrame(() => setRailReady(true))
    return () => window.cancelAnimationFrame(raf)
  }, [])

  function toggleRail() {
    setRailCollapsed((prev) => {
      const next = !prev
      writeRailCollapsed(next)
      return next
    })
  }

  const maxWidth = Math.min(width, 720)
  const column: React.CSSProperties = {
    width: 'min(100%, 720px)',
    maxWidth,
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: 20,
  }

  if (inWorkspace) {
    return (
      <main
        style={{
          height: '100svh',
          display: 'grid',
          gridTemplateColumns: `${railCollapsed ? 64 : 236}px minmax(0, 1fr)`,
          transition: railReady ? 'grid-template-columns 220ms var(--ease-emil-out, var(--gr-ease))' : undefined,
          overflow: 'hidden',
        }}
      >
        <Rail brand={brand} collapsed={railCollapsed} onToggle={toggleRail} />
        <section
          style={{
            overflowY: 'auto',
            padding:
              'clamp(18px, 2.6vw, 30px) clamp(16px, 3vw, 34px) clamp(40px, 6vw, 56px)',
          }}
        >
          <div style={column}>{children}</div>
        </section>
      </main>
    )
  }

  const total = Number(step.match(/of\s+(\d+)/i)?.[1] ?? 0)
  const current = Number(step.match(/step\s+(\d+)/i)?.[1] ?? 0)

  return (
    <main
      style={{
        minHeight: '100svh',
        display: 'flex',
        flexDirection: 'column',
        gap: 'clamp(14px, 3vw, 26px)',
        padding: 'clamp(14px, 3.4vw, 30px) clamp(14px, 4vw, 40px)',
      }}
    >
      <header style={{ display: 'flex', alignItems: 'center', gap: 12, rowGap: 10, flexWrap: 'wrap', minWidth: 0 }}>
        <Logo withWordmark size={24} wordmarkSize={18} />
        <div
          style={{
            marginLeft: 'auto',
            display: 'flex',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <ThemeSwitcher compact />
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
            <span style={{ fontSize: 12, color: 'var(--ink-subtle)', whiteSpace: 'nowrap' }}>
              {step}
            </span>
            {total > 0 && (
              <div
                aria-hidden="true"
                style={{ display: 'flex', alignItems: 'center', gap: 5, width: 96 }}
              >
                {Array.from({ length: total }, (_, i) => {
                  const done = i < current - 1
                  const here = i === current - 1
                  return (
                    <span
                      key={i}
                      style={{
                        flex: 1,
                        height: 4,
                        borderRadius: 999,
                        background: here
                          ? 'var(--accent)'
                          : done
                            ? 'var(--ink)'
                            : 'var(--gr-lift-2)',
                        boxShadow: 'inset 0 0 0 1px var(--line)',
                      }}
                    />
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </header>

      <div
        style={{
          flex: 1,
          display: 'grid',
          placeItems: 'center',
          padding: 'clamp(10px, 3vw, 28px) 0',
          minWidth: 0,
        }}
      >
        <div style={column}>{children}</div>
      </div>
    </main>
  )
}
