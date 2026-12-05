'use client'

import '@/app/preweek.css'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Logo from '@/components/Logo'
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
    <main className="gr-preweek gr-pw-shell">
      <header className="gr-pw-head">
        <a href="/" style={{ display: 'inline-flex', alignItems: 'center' }}>
          <Logo withWordmark size={26} wordmarkSize={19} />
        </a>
        <div className="gr-pw-head-right">
          <div className="gr-pw-step-meta">
            <span className="gr-pw-step-text">Step 3 of 3</span>
            <div aria-hidden="true" className="gr-pw-step-bars">
              <span className="gr-pw-step-bar is-done" />
              <span className="gr-pw-step-bar is-done" />
              <span className="gr-pw-step-bar is-here" />
            </div>
          </div>
        </div>
      </header>

      <div className="gr-pw-center">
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
                  style={{ height: 120, borderRadius: 18 }}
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

const h1: React.CSSProperties = {
  fontSize: 'clamp(28px, 3.6vw, 38px)',
  fontWeight: 600,
  letterSpacing: '-0.03em',
  lineHeight: 1.1,
  color: '#080808',
}
const sub: React.CSSProperties = {
  fontSize: 15,
  lineHeight: 1.55,
  color: '#595959',
  maxWidth: '58ch',
}
