'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Logo from '@/components/Logo'
import WorkspaceNav from '@/components/WorkspaceNav'
import ScheduleEditor from '@/components/ScheduleEditor'
import { readBrand, clearBrand } from '@/lib/client-store'
import { applySchedule, readSchedule, saveSchedule, type ScheduleOverride } from '@/lib/schedule'
import type { Brand } from '@/lib/data'

/**
 * Settings, split by what it is settings *of*.
 *
 * There are two different things a person can mean by "settings" here: how this
 * social account behaves (its schedule), and how Greenroom itself behaves (the
 * theme, whether you are signed in). Putting them in one undifferentiated list is
 * what made this screen feel disorganised, so they are two labelled groups.
 */
export default function Settings() {
  const router = useRouter()
  const [brand, setBrand] = useState<Brand | null>(null)
  const [overrides, setOverrides] = useState<ScheduleOverride>({})
  const [saved, setSaved] = useState(false)
  const [confirmOut, setConfirmOut] = useState(false)

  useEffect(() => {
    const b = readBrand()
    if (!b) {
      router.replace('/reading')
      return
    }
    setBrand(b)
    setOverrides(readSchedule())
  }, [router])

  function change(next: ScheduleOverride) {
    setOverrides(next)
    saveSchedule(next)
    setSaved(true)
    setTimeout(() => setSaved(false), 1600)
  }

  function signOut() {
    clearBrand()
    try {
      localStorage.removeItem('gr-brief')
      localStorage.removeItem('gr-voice')
      localStorage.removeItem('gr-schedule')
      localStorage.removeItem('gr-week-drafts')
      localStorage.removeItem('gr-week-sent')
      localStorage.removeItem('gr-week-items')
      localStorage.removeItem('gr-share-id')
      sessionStorage.removeItem('gr-curtain')
    } catch {
      /* storage may be blocked; leaving still works */
    }
    router.replace('/')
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
        <WorkspaceNav />
        <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--ink-subtle)' }}>
          {saved ? 'Saved' : ''}
        </span>
      </header>

      <div style={{ flex: 1, padding: '26px 28px 48px', overflowY: 'auto' }}>
        <div style={{ maxWidth: 880, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 30 }}>
          {/* ── the social account ─────────────────────────────────────────── */}
          <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <h2 style={{ fontSize: 19, fontWeight: 600, letterSpacing: '-0.02em' }}>This account</h2>
              <p style={{ fontSize: 13, color: 'var(--ink-muted)', lineHeight: 1.55, marginTop: 5, maxWidth: '62ch' }}>
                How {brand?.orgName ?? 'this account'} posts. These slots are what the week is planned
                against.
              </p>
            </div>

            {!brand && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }} aria-hidden>
                {[0, 1, 2].map((i) => (
                  <div key={i} className="skeleton" style={{ height: 128, borderRadius: 14 }} />
                ))}
              </div>
            )}

            {brand && (
              <ScheduleEditor channels={effective} overrides={overrides} onChange={change} />
            )}
          </section>

          {/* ── greenroom itself ───────────────────────────────────────────── */}
          <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <h2 style={{ fontSize: 19, fontWeight: 600, letterSpacing: '-0.02em' }}>Greenroom</h2>
              <p style={{ fontSize: 13, color: 'var(--ink-muted)', lineHeight: 1.55, marginTop: 5, maxWidth: '62ch' }}>
                The workspace itself — not the account.
              </p>
            </div>

            <div className="card" style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 600 }}>Appearance</div>
                  <div style={{ fontSize: 12, color: 'var(--ink-subtle)', marginTop: 2 }}>
                    Four themes. The swatches in the sidebar do the same thing.
                  </div>
                </div>
              </div>

              <div style={{ height: 1, background: 'var(--line)' }} />

              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 600 }}>Start over</div>
                  <div style={{ fontSize: 12, color: 'var(--ink-subtle)', marginTop: 2 }}>
                    Go back through the questions — who the account is for, its voice, its pillars.
                  </div>
                </div>
                <a className="btn-ghost" href="/who" style={{ fontSize: 12.5, padding: '7px 14px' }}>
                  Redo setup
                </a>
              </div>

              <div style={{ height: 1, background: 'var(--line)' }} />

              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 600 }}>Sign out</div>
                  <div style={{ fontSize: 12, color: 'var(--ink-subtle)', marginTop: 2 }}>
                    {confirmOut
                      ? 'This clears the sample data in this browser. You can start again any time.'
                      : 'Ends this session and clears what is stored in this browser.'}
                  </div>
                </div>
                {confirmOut ? (
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="btn-ghost" onClick={() => setConfirmOut(false)} style={{ fontSize: 12.5, padding: '7px 14px' }}>
                      Keep
                    </button>
                    <button className="btn" onClick={signOut} style={{ fontSize: 12.5, padding: '7px 14px' }}>
                      Sign out
                    </button>
                  </div>
                ) : (
                  <button className="btn-ghost" onClick={() => setConfirmOut(true)} style={{ fontSize: 12.5, padding: '7px 14px' }}>
                    Sign out
                  </button>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  )
}
