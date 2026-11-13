'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Logo from '@/components/Logo'
import PlatformIcon from '@/components/PlatformIcon'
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
          router.replace('/api/auth/refresh?next=/reading')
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

  return (
    <main
      style={{
        minHeight: '100svh',
        display: 'flex',
        flexDirection: 'column',
        padding: '28px 36px',
      }}
    >
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Logo withWordmark size={24} wordmarkSize={19} />
        <span style={{ fontSize: 12.5, color: 'var(--ink-subtle)' }}>
          {state.kind === 'ready' ? 'Read' : state.kind === 'error' ? 'Something stopped' : 'Reading your history'}
        </span>
      </header>

      <div style={{ flex: 1, display: 'grid', placeItems: 'center' }}>
        <div style={{ width: 660, display: 'flex', flexDirection: 'column', gap: 24 }}>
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
                style={{ height: 6, borderRadius: 3, background: 'var(--surface-2)', overflow: 'hidden' }}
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
                    background: 'var(--accent)',
                    transition: 'width 260ms ease',
                  }}
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    style={{
                      height: 44,
                      borderRadius: 12,
                      background: 'var(--surface)',
                      opacity: 1 - i * 0.22,
                    }}
                  />
                ))}
              </div>
            </>
          )}

          {state.kind === 'error' && (
            <>
              <h1 style={h1}>That did not finish.</h1>
              <p style={{ ...sub, color: 'var(--ink-muted)' }}>{state.message}</p>
              <div style={{ display: 'flex', gap: 10 }}>
                {state.retry && (
                  <button className="btn" onClick={() => location.reload()}>
                    Try again
                  </button>
                )}
                <a className="btn-ghost" href="/api/auth/start">
                  Reconnect Buffer
                </a>
              </div>
            </>
          )}

          {state.kind === 'ready' && brief && (
            <>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
                <h1 style={{ ...h1, flex: 1 }}>
                  This is {editing ? '…' : ''}
                  {editing ? (
                    <input
                      value={brief.kind}
                      onChange={(e) => patch({ kind: e.target.value })}
                      aria-label="What this account is"
                      style={{
                        font: 'inherit',
                        letterSpacing: 'inherit',
                        color: 'var(--ink)',
                        background: 'transparent',
                        border: 0,
                        borderBottom: '2px solid var(--accent)',
                        outline: 'none',
                        width: '100%',
                        maxWidth: 420,
                        paddingBottom: 2,
                      }}
                    />
                  ) : (
                    brief.kind
                  )}
                  .
                </h1>
                <button
                  onClick={() => setEditing((e) => !e)}
                  style={{
                    background: 'none',
                    border: 0,
                    color: 'var(--accent)',
                    fontSize: 12.5,
                    fontWeight: 600,
                    padding: 0,
                    marginTop: 10,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {editing ? 'Done' : 'Edit'}
                </button>
              </div>

              {editing ? (
                <textarea
                  value={brief.summary}
                  onChange={(e) => patch({ summary: e.target.value })}
                  rows={2}
                  aria-label="Description"
                  style={field}
                />
              ) : (
                <p style={sub}>{brief.summary}</p>
              )}

              <div
                className="card"
                style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 16 }}
              >
                <div>
                  <div style={label}>Who it is for</div>
                  {editing ? (
                    <textarea
                      value={brief.audience}
                      onChange={(e) => patch({ audience: e.target.value })}
                      rows={2}
                      aria-label="Who it is for"
                      style={{ ...field, marginTop: 7, lineHeight: 1.5 }}
                    />
                  ) : (
                    <p style={{ fontSize: 13.5, color: 'var(--ink-muted)', lineHeight: 1.55, marginTop: 4 }}>
                      {brief.audience}
                    </p>
                  )}
                </div>

                <div>
                  <div style={label}>What it is about</div>
                  {editing ? (
                    <input
                      value={brief.subjects.join(', ')}
                      onChange={(e) =>
                        patch({
                          subjects: e.target.value
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      aria-label="What it is about"
                      style={{ ...field, marginTop: 7 }}
                    />
                  ) : (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 7 }}>
                      {brief.subjects.map((s) => (
                        <span key={s} style={chip}>
                          {s}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {state.brand.channels.map((c, i) => {
                  const count = state.brand.posts.filter((p) => p.channelId === c.id).length
                  return (
                    <div
                      key={c.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        background: 'var(--surface)',
                        borderRadius: 12,
                        padding: '13px 16px',
                        fontSize: 13.5,
                        color: 'var(--ink-muted)',
                        animation: `rise 240ms ease ${i * 40}ms both`,
                      }}
                    >
                      <PlatformIcon service={c.service} size={15} />
                      <span style={{ fontWeight: 500 }}>{platform(c.service).label}</span>
                      <span style={{ marginLeft: 'auto', color: 'var(--ink)', fontWeight: 500 }}>
                        {count} {count === 1 ? 'post' : 'posts'}
                      </span>
                      <span className="lamp lamp-ok" />
                    </div>
                  )
                })}
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: 2 }}>
                <a className="btn" href="/voice">
                  Next: your voice
                </a>
              </div>

              <p style={{ fontSize: 12.5, color: 'var(--ink-subtle)' }}>
                {state.brand.mode === 'demo'
                  ? 'Sample account — nothing here touched a Buffer account.'
                  : `Read from ${state.brand.orgName} just now. This brief goes into every post Greenroom writes for you.`}
              </p>
            </>
          )}
        </div>
      </div>

      <style>{`
        @keyframes rise { from { opacity: 0; transform: translateY(8px) } to { opacity: 1; transform: none } }
        @media (prefers-reduced-motion: reduce) { * { animation: none !important } }
      `}</style>
    </main>
  )
}

const h1: React.CSSProperties = {
  fontSize: 'clamp(30px, 3.4vw, 38px)',
  fontWeight: 600,
  letterSpacing: '-0.035em',
  lineHeight: 1.1,
}

const sub: React.CSSProperties = {
  fontSize: 15,
  lineHeight: 1.55,
  color: 'var(--ink-muted)',
  maxWidth: '56ch',
}

const label: React.CSSProperties = {
  fontSize: 10.5,
  fontWeight: 700,
  letterSpacing: '.08em',
  textTransform: 'uppercase',
  color: 'var(--ink-subtle)',
}

const chip: React.CSSProperties = {
  fontSize: 12,
  fontWeight: 500,
  color: 'var(--ink-muted)',
  background: 'var(--surface-2)',
  borderRadius: 100,
  padding: '4px 11px',
}

const field: React.CSSProperties = {
  width: '100%',
  background: 'var(--surface)',
  border: '1px solid var(--line)',
  borderRadius: 9,
  padding: '10px 12px',
  fontSize: 14,
  lineHeight: 1.55,
  color: 'var(--ink)',
  outline: 'none',
  fontFamily: 'inherit',
  resize: 'vertical',
}
