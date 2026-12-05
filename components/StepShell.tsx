'use client'

import '@/app/preweek.css'
import { useEffect, useState } from 'react'
import Logo from '@/components/Logo'
import Rail, { RAIL_COLLAPSED_KEY, readRailCollapsed } from '@/components/Rail'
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
    <main className="gr-preweek gr-pw-shell">
      <header className="gr-pw-head">
        <a href="/" style={{ display: 'inline-flex', alignItems: 'center' }}>
          <Logo withWordmark size={26} wordmarkSize={19} />
        </a>
        <div className="gr-pw-head-right">
          <div className="gr-pw-step-meta">
            <span className="gr-pw-step-text">{step}</span>
            {total > 0 && (
              <div aria-hidden="true" className="gr-pw-step-bars">
                {Array.from({ length: total }, (_, i) => {
                  const done = i < current - 1
                  const here = i === current - 1
                  return (
                    <span
                      key={i}
                      className={`gr-pw-step-bar${here ? ' is-here' : done ? ' is-done' : ''}`}
                    />
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="gr-pw-center">
        <div style={column}>{children}</div>
      </div>
    </main>
  )
}
