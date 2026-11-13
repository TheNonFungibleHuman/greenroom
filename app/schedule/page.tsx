'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Logo from '@/components/Logo'
import PlatformIcon from '@/components/PlatformIcon'
import { platform } from '@/lib/platforms'
import { readBrand } from '@/lib/client-store'
import type { Brand } from '@/lib/data'

const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const
const LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export default function Schedule() {
  const router = useRouter()
  const [brand, setBrand] = useState<Brand | null>(null)

  useEffect(() => {
    const b = readBrand()
    if (!b) {
      router.replace('/reading')
      return
    }
    setBrand(b)
  }, [router])

  return (
    <main style={shell}>
      <header style={head}>
        <Logo withWordmark size={24} wordmarkSize={19} />
        <span style={step}>Step 3 of 3</span>
      </header>

      <div style={center}>
        <div style={{ width: 780, display: 'flex', flexDirection: 'column', gap: 20 }}>
          <h1 style={h1}>Here is when you actually post.</h1>
          <p style={sub}>
            Read from each channel’s Buffer posting schedule. Paused days are shown, not hidden —
            Greenroom will never plan for one.
          </p>

          {!brand && (
            <div style={{ height: 300, borderRadius: 12, background: 'var(--surface)' }} />
          )}

          {brand && (
            <>
              <div className="card" style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '150px repeat(7, 1fr)',
                    gap: 4,
                    paddingBottom: 6,
                  }}
                >
                  <span />
                  {LABELS.map((d) => (
                    <span key={d} style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--ink-subtle)', textAlign: 'center' }}>
                      {d}
                    </span>
                  ))}
                </div>

                {brand.channels.map((c) => (
                  <div
                    key={c.id}
                    style={{ display: 'grid', gridTemplateColumns: '150px repeat(7, 1fr)', gap: 4, alignItems: 'center' }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 500 }}>
                      <PlatformIcon service={c.service} size={14} />
                      {platform(c.service).label}
                    </span>
                    {DAYS.map((d) => {
                      const day = c.postingSchedule.find((s) => s.day === d)
                      const on = day && !day.paused && day.times.length > 0
                      return (
                        <span key={d} style={{ height: 30, display: 'grid', placeItems: 'center' }}>
                          <span
                            className="lamp"
                            style={{
                              background: on ? 'var(--accent)' : 'var(--surface-2)',
                              opacity: on ? 1 : 0.9,
                            }}
                          />
                        </span>
                      )
                    })}
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {brand.channels.map((c) => {
                  const active = c.postingSchedule.filter((s) => !s.paused && s.times.length > 0)
                  const times = active.flatMap((s) => s.times)
                  const unique = Array.from(new Set(times)).sort()
                  const perWeek = times.length
                  return (
                    <div key={c.id} style={{ display: 'flex', gap: 10, fontSize: 13, color: 'var(--ink-muted)' }}>
                      <span style={{ minWidth: 96, fontWeight: 500, color: 'var(--ink)' }}>
                        {platform(c.service).label}
                      </span>
                      <span>
                        {active.map((s) => s.day).join(', ') || 'nothing scheduled'}
                        {unique.length ? ` at ${unique.join(', ')}` : ''} — {perWeek}× a week
                      </span>
                    </div>
                  )
                })}
              </div>

              <p style={{ fontSize: 12.5, color: 'var(--ink-subtle)' }}>
                {brand.channels.some((c) => c.isQueuePaused)
                  ? 'A queue is paused, so Greenroom will hold that channel back until it is running again.'
                  : 'Every queue is running. Sunday is quiet on all four channels.'}
              </p>

              <div style={{ display: 'flex', gap: 10, marginTop: 2 }}>
                <a className="btn" href="/week?plan=1">
                  Plan my first week
                </a>
                <a className="btn-ghost" href="/settings">
                  Change the schedule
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
