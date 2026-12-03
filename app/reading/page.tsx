'use client'

import { refreshThen } from '@/lib/refresh-session'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Logo from '@/components/Logo'
import PlatformIcon from '@/components/PlatformIcon'
import ThemeSwitcher from '@/components/ThemeSwitcher'
import BrandBriefEditor from '@/components/BrandBriefEditor'
import { platform } from '@/lib/platforms'
import { saveBrand } from '@/lib/client-store'
import type { Brand } from '@/lib/data'
import type { AccountBrief } from '@/lib/seed'

type State =
  | { kind: 'reading' }
  | { kind: 'ready'; brand: Brand }
  | { kind: 'error'; message: string; retry: boolean }

export default function Reading() {
  const router = useRouter()
  const [state, setState] = useState<State>({ kind: 'reading' })
  const [progress, setProgress] = useState(6)

  // This screen is the account's own description of itself, so it has to be
  // editable — a model's reading is a first guess, and the owner is the source.
  const [brief, setBrief] = useState<AccountBrief | null>(null)
  const [editing, setEditing] = useState(false)

  function patch(p: Partial<AccountBrief>) {
    setBrief((prev) => {
      if (!prev) return prev
      const next = { ...prev, ...p }
      try {
        localStorage.setItem('gr-brief', JSON.stringify(next))
      } catch {
        /* the edit still applies for this visit */
      }
      return next
    })
  }

  // Progress is a real signal, not decoration: it advances while the request is
  // open and stops when it settles. It never reaches 100 until data is in hand.
  useEffect(() => {
    if (state.kind !== 'reading') return
    const id = setInterval(() => setProgress((p) => (p < 88 ? p + Math.max(1, (92 - p) / 12) : p)), 260)
    return () => clearInterval(id)
  }, [state.kind])

  useEffect(() => {
    let cancelled = false

    async function run() {
      try {
        const res = await fetch('/api/brand', { cache: 'no-store' })
        if (cancelled) return

        if (res.status === 401) {
          refreshThen('/reading')
          return
        }
        if (res.status === 403) {
          router.replace('/api/auth/start')
          return
        }

        const body = await res.json()
        if (!res.ok) {
          setState({
            kind: 'error',
            message: body?.message ?? 'Greenroom could not read your Buffer account.',
            retry: true,
          })
          return
        }

        const brand = body as Brand
        saveBrand(brand)

        // The two demo accounts must not share a memory. Every cached piece of setup —
        // the brief, the voice, the pillar mix, the schedule — used to be global, so
        // starting the personal flow after the client one showed the client's answers.
        // This is the gate both flows pass through, so it is where the separation lives.
        try {
          const scope = `${brand.accountType}:${brand.orgName}`
          const marker = localStorage.getItem('gr-account')
          if (marker && marker !== scope) {
            for (const k of ['gr-brief', 'gr-voice', 'gr-schedule', 'gr-pillars', 'gr-share-id', 'gr-promoted', 'gr-share-links']) {
              localStorage.removeItem(k)
            }
            for (const k of Object.keys(localStorage)) {
              if (k.startsWith('gr-week-')) localStorage.removeItem(k)
            }
          }
          // Reaching this screen means setup is being done, whoever is doing it and
          // whatever an earlier visit left behind. Without this the voice and pillars
          // screens — which are part of signing up — wear the workspace rail, complete
          // with Week / Calendar / Pillars, before the account has a week at all.
          localStorage.removeItem('gr-onboarded')
          localStorage.setItem('gr-account', scope)
        } catch {
          /* storage may be blocked; the flow still runs with what it read */
        }

        // An edit made earlier wins over the read, so coming back to this screen
        // does not quietly undo what the owner wrote.
        let saved: AccountBrief | null = null
        try {
          const raw = localStorage.getItem('gr-brief')
          if (raw) saved = JSON.parse(raw) as AccountBrief
        } catch {
          /* fall back to what was read */
        }
        setBrief(saved ?? brand.brief)

        setProgress(100)
        setTimeout(() => !cancelled && setState({ kind: 'ready', brand }), 320)
      } catch {
        if (!cancelled) {
          setState({
            kind: 'error',
            message: 'Greenroom could not reach the server. Check the connection and try again.',
            retry: true,
          })
        }
      }
    }

    run()
    return () => {
      cancelled = true
    }
  }, [router])

  const statusLabel =
    state.kind === 'ready' ? 'Read' : state.kind === 'error' ? 'Something stopped' : 'Reading your history'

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
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          rowGap: 10,
          flexWrap: 'wrap',
          minWidth: 0,
        }}
      >
        <a href="/" style={{ display: 'inline-flex', alignItems: 'center' }}>
          <Logo withWordmark size={24} wordmarkSize={18} />
        </a>
        <div
          style={{
            marginLeft: 'auto',
            display: 'flex',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <ThemeSwitcher compact />
          <span style={{ fontSize: 12, color: 'var(--ink-subtle)', whiteSpace: 'nowrap' }}>
            {statusLabel}
          </span>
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
        <div
          style={{
            width: 'min(100%, 680px)',
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
          }}
        >
          {state.kind === 'reading' && (
            <>
              <h1 style={h1}>
                Reading your
                <br />
                history.
              </h1>
              <p style={sub}>
                Working out what you write about and how you sound. This runs once — after this,
                Greenroom remembers.
              </p>
              <div
                style={{
                  height: 6,
                  borderRadius: 'var(--gr-r-pill)',
                  background: 'var(--gr-well)',
                  boxShadow: 'inset 0 0 0 1px var(--line)',
                  overflow: 'hidden',
                }}
                role="progressbar"
                aria-label="Reading your Buffer history"
                aria-valuenow={Math.round(progress)}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${progress}%`,
                    borderRadius: 'var(--gr-r-pill)',
                    background: progress >= 100 ? 'var(--ok)' : 'var(--lamp-wait)',
                    transition: 'width 260ms var(--gr-ease), background-color 200ms var(--gr-ease)',
                  }}
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }} aria-hidden="true">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="skeleton"
                    style={{
                      height: 48,
                      borderRadius: 'var(--gr-r-card)',
                      opacity: 1 - i * 0.22,
                    }}
                  />
                ))}
              </div>
            </>
          )}

          {state.kind === 'error' && (
            <section
              className="gr-panel"
              style={{
                padding: 'clamp(20px, 4vw, 28px)',
                display: 'flex',
                flexDirection: 'column',
                gap: 16,
              }}
            >
              <h1 style={h1}>That did not finish.</h1>
              <p style={{ ...sub, color: 'var(--ink-muted)' }}>{state.message}</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                {state.retry && (
                  <button type="button" className="btn" onClick={() => location.reload()}>
                    Try again
                  </button>
                )}
                <a className="btn-ghost" href="/api/auth/start">
                  Reconnect Buffer
                </a>
              </div>
            </section>
          )}

          {state.kind === 'ready' && brief && (
            <>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, flexWrap: 'wrap' }}>
                <h1 style={{ ...h1, flex: '1 1 240px', minWidth: 0 }}>This is {brief.kind}.</h1>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => setEditing((e) => !e)}
                >
                  {editing ? 'Done' : 'Edit'}
                </button>
              </div>

              {editing ? (
                <div className="card" style={{ padding: 'clamp(16px, 3vw, 22px)' }}>
                  <BrandBriefEditor brief={brief} onChange={(next) => patch(next)} editing />
                </div>
              ) : (
                <>
                  <p style={sub}>{brief.summary}</p>
                  <div
                    className="card"
                    style={{
                      padding: 'clamp(16px, 3vw, 22px)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 16,
                    }}
                  >
                    <div>
                      <div style={label}>Who it is for</div>
                      <p
                        style={{
                          fontSize: 14,
                          color: 'var(--ink-muted)',
                          lineHeight: 1.55,
                          marginTop: 5,
                        }}
                      >
                        {brief.audience}
                      </p>
                    </div>
                    <div>
                      <div style={label}>What it is about</div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                        {brief.subjects.map((s) => (
                          <span key={s} className="gr-chip">
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {state.brand.channels.map((c, i) => {
                  const count = state.brand.posts.filter((p) => p.channelId === c.id).length
                  return (
                    <div
                      key={c.id}
                      className="card rise-in"
                      style={
                        {
                          '--i': i,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 12,
                          padding: '13px 16px',
                          fontSize: 14,
                          color: 'var(--ink-muted)',
                          minWidth: 0,
                        } as React.CSSProperties
                      }
                    >
                      <PlatformIcon service={c.service} size={15} />
                      <span
                        style={{
                          fontWeight: 500,
                          color: 'var(--ink)',
                          minWidth: 0,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {platform(c.service).label}
                      </span>
                      <span
                        style={{
                          marginLeft: 'auto',
                          color: 'var(--ink)',
                          fontWeight: 500,
                          fontVariantNumeric: 'tabular-nums',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {count} {count === 1 ? 'post' : 'posts'}
                      </span>
                      <span className="lamp lamp-ok" aria-hidden="true" />
                    </div>
                  )
                })}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 2 }}>
                <a className="btn" href="/voice">
                  Next: your voice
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
  fontSize: 'clamp(28px, 3.4vw, 36px)',
  fontWeight: 600,
  letterSpacing: '-0.025em',
  lineHeight: 1.12,
}

const sub: React.CSSProperties = {
  fontSize: 15,
  lineHeight: 1.55,
  color: 'var(--ink-muted)',
  maxWidth: '56ch',
}

const label: React.CSSProperties = {
  fontSize: 11,
  fontWeight: 600,
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
  color: 'var(--ink-subtle)',
}
