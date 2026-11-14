'use client'

import { useEffect, useState } from 'react'
import Logo from '@/components/Logo'
import Rail from '@/components/Rail'
import ThemeSwitcher from '@/components/ThemeSwitcher'
import { readBrand } from '@/lib/client-store'
import type { Brand } from '@/lib/data'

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
  const [railOpen, setRailOpen] = useState(true)

  useEffect(() => {
    try {
      setInWorkspace(localStorage.getItem('gr-onboarded') === '1')
    } catch {
      /* no storage: treat it as first run */
    }
    setBrand(readBrand())
  }, [])

  if (inWorkspace) {
    return (
      <main
        style={{
          height: '100svh',
          display: 'grid',
          gridTemplateColumns: `${railOpen ? 236 : 64}px minmax(0, 1fr)`,
          overflow: 'hidden',
        }}
      >
        <Rail brand={brand} collapsed={!railOpen} onToggle={() => setRailOpen((o) => !o)} />
        <section style={{ overflowY: 'auto', padding: '30px 34px 56px' }}>
          <div style={{ maxWidth: width, display: 'flex', flexDirection: 'column', gap: 20 }}>{children}</div>
        </section>
      </main>
    )
  }

  return (
    <main style={shell}>
      <header style={head}>
        <Logo withWordmark size={24} wordmarkSize={19} />
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 14 }}>
          <ThemeSwitcher compact />
          <span style={stepStyle}>{step}</span>
        </div>
      </header>
      <div style={center}>
        <div style={{ width, display: 'flex', flexDirection: 'column', gap: 20 }}>{children}</div>
      </div>
    </main>
  )
}

const shell: React.CSSProperties = { minHeight: '100svh', display: 'flex', flexDirection: 'column', padding: '28px 36px' }
const head: React.CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' }
const stepStyle: React.CSSProperties = { fontSize: 12.5, color: 'var(--ink-subtle)' }
const center: React.CSSProperties = { flex: 1, display: 'grid', placeItems: 'center', padding: '20px 0' }
