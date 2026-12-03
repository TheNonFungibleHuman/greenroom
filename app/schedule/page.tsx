'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Logo from '@/components/Logo'
import ThemeSwitcher from '@/components/ThemeSwitcher'
import ScheduleEditor from '@/components/ScheduleEditor'
import { ensureBrand, readBrand } from '@/lib/client-store'
import { readSchedule, saveSchedule, type ScheduleOverride } from '@/lib/schedule'
import type { Brand } from '@/lib/data'

/**
 * The schedule step.
 *
 * It used to show the schedule read-only and link out to settings to change it,
 * which dropped a first-time user into the workspace chrome mid-flow. A screen that
 * shows the schedule should let you change it.
 */
export default function Schedule() {
  const router = useRouter()
  const [brand, setBrand] = useState<Brand | null>(null)
  const [overrides, setOverrides] = useState<ScheduleOverride>({})

  useEffect(() => {
    const b = readBrand()
    if (b) {
      setBrand(b)
      setOverrides(readSchedule())
      return
    }
    // No cache in this tab: ask the server before assuming this account is new.
    let cancelled = false
    ensureBrand().then((fresh) => {
      if (cancelled) return
      if (!fresh) {
        router.replace('/reading')
        return
      }
      setBrand(fresh)
      setOverrides(readSchedule())
    })
    return () => {
      cancelled = true
    }
  }, [router])

  function change(next: ScheduleOverride) {
    setOverrides(next)
    saveSchedule(next)
  }

  return (
    <main style={shell}>
      <header style={head}>
        <a href="/" style={{ display: 'inline-flex', alignItems: 'center' }}>
          <Logo withWordmark size={24} wordmarkSize={18} />
        </a>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 14 }}>
          <ThemeSwitcher compact />
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
            <span style={step}>Step 3 of 3</span>
            <div
              aria-hidden="true"
              style={{ display: 'flex', alignItems: 'center', gap: 5, width: 96 }}
            >
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  style={{
                    flex: 1,
                    height: 4,
                    borderRadius: 'var(--gr-r-pill)',
                    background: i === 2 ? 'var(--accent)' : 'var(--ink)',
                    boxShadow: 'inset 0 0 0 1px var(--line)',
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      </header>

      <div style={center}>
        <div
          style={{
            width: 'min(100%, 780px)',
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
          }}
        >
          <div>
            <h1 style={h1}>Here is when you actually post.</h1>
            <p style={{ ...sub, marginTop: 10 }}>
              Read from each channel’s Buffer schedule. Pause a day and it contributes nothing; add
              a time and the planner can fill it. Greenroom never plans for a paused day.
            </p>
          </div>

          {!brand && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }} aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="skeleton"
                  style={{ height: 120, borderRadius: 'var(--gr-r-card)' }}
                />
              ))}
            </div>
          )}

          {brand && (
            <>
              <div style={{ width: '100%', minWidth: 0, overflowX: 'auto' }}>
                <ScheduleEditor
                  channels={brand.channels}
                  overrides={overrides}
                  onChange={change}
                  compact
                />
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 2 }}>
                <a className="btn" href="/week">
                  Continue to your week
                </a>
                <a className="btn-ghost" href="/pillars">
                  Back
                </a>
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  )
}

const shell: React.CSSProperties = {
  minHeight: '100svh',
  display: 'flex',
  flexDirection: 'column',
  gap: 'clamp(14px, 3vw, 26px)',
  padding: 'clamp(14px, 3.4vw, 30px) clamp(14px, 4vw, 40px)',
}
const head: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  rowGap: 10,
  flexWrap: 'wrap',
  minWidth: 0,
}
const step: React.CSSProperties = { fontSize: 12, color: 'var(--ink-subtle)', whiteSpace: 'nowrap' }
const center: React.CSSProperties = {
  flex: 1,
  display: 'grid',
  placeItems: 'center',
  padding: 'clamp(10px, 3vw, 28px) 0',
  minWidth: 0,
}
const h1: React.CSSProperties = {
  fontSize: 'clamp(28px, 3.2vw, 36px)',
  fontWeight: 600,
  letterSpacing: '-0.025em',
  lineHeight: 1.12,
}
const sub: React.CSSProperties = {
  fontSize: 15,
  lineHeight: 1.55,
  color: 'var(--ink-muted)',
  maxWidth: '58ch',
}
