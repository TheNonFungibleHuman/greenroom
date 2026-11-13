'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Logo from '@/components/Logo'
import PlatformIcon from '@/components/PlatformIcon'
import { platform } from '@/lib/platforms'
import { readBrand } from '@/lib/client-store'
import { applySchedule, blankWeek, DAY_LABELS, readSchedule, saveSchedule, slotsPerWeek, type DayRule, type ScheduleOverride } from '@/lib/schedule'
import type { Brand } from '@/lib/data'

/**
 * The posting schedule, editable.
 *
 * Buffer's schedule is what the week is planned against, but it is rarely right for
 * a new account — which often has no schedule at all — so the plan has to be driven
 * by what the person intends, not by what the account last knew.
 */
export default function Settings() {
  const router = useRouter()
  const [brand, setBrand] = useState<Brand | null>(null)
  const [overrides, setOverrides] = useState<ScheduleOverride>({})
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    const b = readBrand()
    if (!b) {
      router.replace('/reading')
      return
    }
    setBrand(b)
    setOverrides(readSchedule())
  }, [router])

  function setDay(channelId: string, index: number, patch: Partial<DayRule>) {
    if (!brand) return
    const base =
      overrides[channelId] ??
      (brand.channels.find((c) => c.id === channelId)?.postingSchedule as DayRule[] | undefined) ??
      blankWeek()
    const next = base.map((d, i) => (i === index ? { ...d, ...patch } : d))
    const all = { ...overrides, [channelId]: next }
    setOverrides(all)
    saveSchedule(all)
    setSaved(true)
    setTimeout(() => setSaved(false), 1600)
  }

  function resetChannel(channelId: string) {
    const all = { ...overrides }
    delete all[channelId]
    setOverrides(all)
    saveSchedule(all)
  }

  const effective = brand ? applySchedule(brand.channels, overrides) : []

  return (
    <main style={{ minHeight: '100svh', display: 'flex', flexDirection: 'column' }}>
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          padding: '18px 28px',
          borderBottom: '1px solid var(--line)',
        }}
      >
        <Logo withWordmark size={24} wordmarkSize={19} />
        <nav style={{ display: 'flex', gap: 4, marginLeft: 20 }}>
          {[
            { l: 'Week', href: '/week' },
            { l: 'Calendar', href: '/calendar' },
            { l: 'Profile', href: '/profile' },
            { l: 'Settings', href: '/settings' },
          ].map((n) => (
            <a
              key={n.href}
              href={n.href}
              style={{
                fontSize: 12.5,
                fontWeight: 600,
                padding: '6px 12px',
                borderRadius: 100,
                color: n.href === '/settings' ? 'var(--accent-ink)' : 'var(--ink-muted)',
                background: n.href === '/settings' ? 'var(--accent)' : 'transparent',
              }}
            >
              {n.l}
            </a>
          ))}
        </nav>
        <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--ink-subtle)' }}>
          {saved ? 'Saved' : 'Changes save as you edit'}
        </span>
      </header>

      <div style={{ flex: 1, padding: '26px 28px 40px', overflowY: 'auto' }}>
        <div style={{ maxWidth: 900, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div>
            <h1 style={{ fontSize: 28, fontWeight: 600, letterSpacing: '-0.035em' }}>Posting schedule</h1>
            <p style={{ fontSize: 14, lineHeight: 1.55, color: 'var(--ink-muted)', marginTop: 8, maxWidth: '62ch' }}>
              This is where the week gets its slots. Pause a day and it contributes nothing; add a time
              and the planner can fill it.
            </p>
          </div>

          {!brand && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }} aria-hidden>
              {[0, 1, 2].map((i) => (
                <div key={i} className="skeleton" style={{ height: 132, borderRadius: 14 }} />
              ))}
            </div>
          )}

          {effective.map((c) => {
            const rules = (c.postingSchedule as DayRule[]) ?? blankWeek()
            const total = slotsPerWeek(rules)
            const edited = Boolean(overrides[c.id])
            return (
              <section key={c.id} className="card" style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <PlatformIcon service={c.service} size={16} />
                  <span style={{ fontSize: 13.5, fontWeight: 600 }}>{c.name}</span>
                  <span style={{ fontSize: 12, color: 'var(--ink-subtle)' }}>{platform(c.service).label}</span>
                  <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--ink-subtle)' }}>
                    {total} {total === 1 ? 'slot' : 'slots'} a week
                  </span>
                  {edited && (
                    <button
                      onClick={() => resetChannel(c.id)}
                      style={{ background: 'none', border: 0, color: 'var(--ink-subtle)', fontSize: 11.5, fontWeight: 600 }}
                    >
                      Reset
                    </button>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0,1fr))', gap: 8 }}>
                  {rules.map((d, i) => (
                    <div key={d.day} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <button
                        onClick={() => setDay(c.id, i, { paused: !d.paused })}
                        aria-pressed={!d.paused}
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          letterSpacing: '.05em',
                          textTransform: 'uppercase',
                          padding: '6px 0',
                          borderRadius: 7,
                          border: '1px solid ' + (d.paused ? 'var(--line)' : 'transparent'),
                          background: d.paused ? 'transparent' : 'var(--surface-2)',
                          color: d.paused ? 'var(--ink-subtle)' : 'var(--ink)',
                        }}
                      >
                        {DAY_LABELS[i]}
                      </button>

                      {!d.paused &&
                        d.times.map((t, ti) => (
                          <div key={ti} style={{ display: 'flex', gap: 2 }}>
                            <input
                              type="time"
                              value={t}
                              aria-label={`${DAY_LABELS[i]} time ${ti + 1}`}
                              onChange={(e) =>
                                setDay(c.id, i, {
                                  times: d.times.map((x, xi) => (xi === ti ? e.target.value : x)),
                                })
                              }
                              style={{
                                width: '100%',
                                minWidth: 0,
                                background: 'var(--surface-2)',
                                border: '1px solid var(--line)',
                                borderRadius: 6,
                                padding: '4px 5px',
                                fontSize: 11,
                                color: 'var(--ink)',
                                colorScheme: 'dark',
                                outline: 'none',
                              }}
                            />
                            <button
                              onClick={() => setDay(c.id, i, { times: d.times.filter((_, xi) => xi !== ti) })}
                              aria-label="Remove time"
                              style={{ background: 'none', border: 0, color: 'var(--ink-subtle)', fontSize: 12, padding: '0 2px' }}
                            >
                              ×
                            </button>
                          </div>
                        ))}

                      {!d.paused && (
                        <button
                          onClick={() => setDay(c.id, i, { times: [...d.times, '12:00'] })}
                          style={{
                            fontSize: 10.5,
                            fontWeight: 600,
                            color: 'var(--ink-subtle)',
                            background: 'none',
                            border: '1px dashed var(--line)',
                            borderRadius: 6,
                            padding: '3px 0',
                          }}
                        >
                          +
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )
          })}

          {brand && (
            <p style={{ fontSize: 12, color: 'var(--ink-subtle)', lineHeight: 1.55 }}>
              {brand.mode === 'demo'
                ? 'Sample account — this schedule is stored in this browser and never written back to Buffer.'
                : 'Saved in this browser for now. Writing the schedule back to Buffer needs a mutation the API does not document yet.'}
            </p>
          )}
        </div>
      </div>
    </main>
  )
}
