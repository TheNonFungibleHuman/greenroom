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
        <Logo withWordmark size={24} wordmarkSize={19} />
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 14 }}>
          <ThemeSwitcher compact />
          <span style={step}>Step 3 of 3</span>
        </div>
      </header>

      <div style={center}>
        <div style={{ width: 800, display: 'flex', flexDirection: 'column', gap: 18 }}>
          <h1 style={h1}>Here is when you actually post.</h1>
          <p style={sub}>
            Read from each channel’s Buffer schedule. Pause a day and it contributes nothing; add a
            time and the planner can fill it. Greenroom never plans for a paused day.
          </p>

          {!brand && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }} aria-hidden>
              {[0, 1, 2].map((i) => (
                <div key={i} className="skeleton" style={{ height: 120, borderRadius: 14 }} />
              ))}
            </div>
          )}

          {brand && (
            <>
              <ScheduleEditor channels={brand.channels} overrides={overrides} onChange={change} compact />

              <div style={{ display: 'flex', gap: 10, marginTop: 2 }}>
                <a className="btn" href="/week">
                  Plan my first week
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

const shell: React.CSSProperties = { minHeight: '100svh', display: 'flex', flexDirection: 'column', padding: '28px 36px' }
const head: React.CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' }
const step: React.CSSProperties = { fontSize: 12.5, color: 'var(--ink-subtle)' }
const center: React.CSSProperties = { flex: 1, display: 'grid', placeItems: 'center', padding: '20px 0' }
const h1: React.CSSProperties = { fontSize: 'clamp(28px, 3.2vw, 36px)', fontWeight: 600, letterSpacing: '-0.035em', lineHeight: 1.1 }
const sub: React.CSSProperties = { fontSize: 15, lineHeight: 1.55, color: 'var(--ink-muted)', maxWidth: '58ch' }
