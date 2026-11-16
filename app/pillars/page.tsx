'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import StepShell from '@/components/StepShell'
import { ensureBrand, mixOf, readBrand, suggestedPillars, type MixSlice } from '@/lib/client-store'
import type { Brand } from '@/lib/data'
import { pillarsFor } from '@/lib/seed'

const WORDS: Record<number, string> = { 1: 'One', 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six' }

export default function Pillars() {
  const router = useRouter()
  const [mix, setMix] = useState<MixSlice[] | null>(null)
  const [editing, setEditing] = useState<number | null>(null)
  const [adding, setAdding] = useState(false)
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [inWorkspace, setInWorkspace] = useState(false)
  // Keyed on the account type, not on how many pillars happen to have posts.
  const [isClient, setIsClient] = useState(false)

  useEffect(() => {
    let cancelled = false

    const apply = (brand: Brand) => {
      if (cancelled) return
      try {
        setInWorkspace(localStorage.getItem('gr-onboarded') === '1')
      } catch {
        /* stays in setup mode */
      }
      setIsClient(brand.accountType === 'client')

      const saved = localStorage.getItem('gr-pillars')
      if (saved) {
        try {
          const parsed = JSON.parse(saved) as MixSlice[]
          // A mix saved under one account type must not smuggle Personal into a
          // client account, so it is filtered against what this account allows.
          const allowed = pillarsFor(brand.accountType) as string[]
          const kept = parsed.filter((p) => allowed.includes(p.pillar))
          if (Array.isArray(kept) && kept.length) {
            setMix(kept)
            return
          }
        } catch {
          /* fall through to the computed split */
        }
      }
      setMix(mixOf(brand))
      // A pillar the account has never written is offered, never assumed. Listing it
      // with a count of zero was how Personal appeared on an account with none.
      setSuggestions(suggestedPillars(brand))
    }

    const cached = readBrand()
    if (cached) {
      apply(cached)
      return
    }
    // No cache in this tab: ask the server before assuming this account is new.
    ensureBrand().then((fresh) => {
      if (!fresh) {
        router.replace('/reading')
        return
      }
      apply(fresh)
    })
    return () => {
      cancelled = true
    }
  }, [router])

  function persist(next: MixSlice[]) {
    const total = next.reduce((n, m) => n + m.count, 0) || 1
    const withPct = next.map((m) => ({ ...m, pct: Math.round((m.count / total) * 100) }))
    setMix(withPct)
    localStorage.setItem('gr-pillars', JSON.stringify(withPct))
  }

  function rename(i: number, name: string) {
    if (!mix) return
    const trimmed = name.trim()
    if (!trimmed) return
    persist(mix.map((m, idx) => (idx === i ? { ...m, pillar: trimmed } : m)))
    setEditing(null)
  }

  function remove(i: number) {
    if (!mix || mix.length <= 2) return
    persist(mix.filter((_, idx) => idx !== i))
  }

  function add(name: string) {
    if (!mix) return
    const trimmed = name.trim()
    if (!trimmed) return
    persist([...mix, { pillar: trimmed, count: 0, pct: 0 }])
    setAdding(false)
  }

  return (
    <StepShell step="Step 2 of 3" width={720}>
          <h1 style={h1}>
            {mix ? `${WORDS[mix.length] ?? mix.length} pillars` : 'Your pillars'}, from what you already write.
          </h1>
          <p style={sub}>
            Click a name to rename it, or drop one. These decide the shape of every week you plan.
            {isClient ? ' A client account has no Personal pillar — a brand is not a person.' : ''}
          </p>

          {!mix && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {[0, 1, 2].map((i) => (
                <div key={i} style={{ height: 54, borderRadius: 12, background: 'var(--surface)', opacity: 1 - i * 0.15 }} />
              ))}
            </div>
          )}

          {mix && (
            <>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                {mix.map((m, i) => (
                  <div
                    key={`${m.pillar}-${i}`}
                    className="card"
                    style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '15px 18px' }}
                  >
                    <span
                      className="lamp"
                      style={{ background: 'var(--accent)', opacity: 1 - i * 0.2 }}
                    />
                    {editing === i ? (
                      <input
                        autoFocus
                        defaultValue={m.pillar}
                        onBlur={(e) => rename(i, e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') rename(i, (e.target as HTMLInputElement).value)
                          if (e.key === 'Escape') setEditing(null)
                        }}
                        style={{
                          fontSize: 15,
                          fontWeight: 600,
                          background: 'var(--surface-2)',
                          color: 'var(--ink)',
                          border: 0,
                          borderRadius: 6,
                          padding: '4px 8px',
                          fontFamily: 'inherit',
                        }}
                      />
                    ) : (
                      <button
                        onClick={() => setEditing(i)}
                        style={{
                          fontSize: 15,
                          fontWeight: 600,
                          letterSpacing: '-0.01em',
                          background: 'none',
                          border: 0,
                          color: 'var(--ink)',
                          padding: 0,
                          textAlign: 'left',
                        }}
                      >
                        {m.pillar}
                      </button>
                    )}
                    <span style={{ marginLeft: 'auto', fontSize: 12.5, color: 'var(--ink-subtle)' }}>
                      {m.count} {m.count === 1 ? 'post' : 'posts'}
                    </span>
                    <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--ink-muted)', width: 42, textAlign: 'right' }}>
                      {m.pct}%
                    </span>
                    <button
                      onClick={() => remove(i)}
                      aria-label={`Remove ${m.pillar}`}
                      disabled={mix.length <= 2}
                      style={{
                        background: 'none',
                        border: 0,
                        color: mix.length <= 2 ? 'var(--surface-2)' : 'var(--ink-subtle)',
                        fontSize: 16,
                        lineHeight: 1,
                        width: 26,
                      }}
                    >
                      ×
                    </button>
                  </div>
                ))}

                {adding ? (
                  <div className="card" style={{ display: 'flex', gap: 10, padding: '13px 16px' }}>
                    <input
                      autoFocus
                      placeholder="Name a pillar"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') add((e.target as HTMLInputElement).value)
                        if (e.key === 'Escape') setAdding(false)
                      }}
                      onBlur={(e) => add(e.target.value)}
                      style={{
                        flex: 1,
                        fontSize: 14,
                        background: 'transparent',
                        border: 0,
                        color: 'var(--ink)',
                        fontFamily: 'inherit',
                        outline: 'none',
                      }}
                    />
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {suggestions.length > 0 && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 12, color: 'var(--ink-subtle)' }}>Suggested:</span>
                        {suggestions.map((s) => (
                          <button
                            key={s}
                            onClick={() => {
                              add(s)
                              setSuggestions((prev) => prev.filter((x) => x !== s))
                            }}
                            style={{
                              fontSize: 12.5,
                              fontWeight: 600,
                              color: 'var(--accent)',
                              background: 'color-mix(in srgb, var(--accent) 12%, transparent)',
                              border: '1px solid color-mix(in srgb, var(--accent) 26%, transparent)',
                              borderRadius: 100,
                              padding: '5px 11px',
                            }}
                          >
                            + {s}
                          </button>
                        ))}
                      </div>
                    )}
                    <button
                      onClick={() => setAdding(true)}
                      style={{
                        textAlign: 'left',
                        background: 'var(--surface-2)',
                        border: 0,
                        borderRadius: 12,
                        padding: '14px 18px',
                        fontSize: 13.5,
                        color: 'var(--ink-muted)',
                        fontWeight: 500,
                      }}
                    >
                      + Add a pillar
                    </button>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', height: 9, borderRadius: 5, overflow: 'hidden', gap: 3 }}>
                {mix.map((m, i) => (
                  <div
                    key={i}
                    style={{
                      width: `${m.pct}%`,
                      background: 'var(--accent)',
                      opacity: 1 - i * 0.2,
                      transition: 'width 220ms ease',
                    }}
                  />
                ))}
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: 2 }}>
                {inWorkspace ? (
                  <a className="btn" href="/week">
                    Done
                  </a>
                ) : (
                  <>
                    <a className="btn" href="/schedule">
                      Continue
                    </a>
                    <a className="btn-ghost" href="/voice">
                      Back
                    </a>
                  </>
                )}
              </div>
            </>
          )}
    </StepShell>
  )
}

const shell: React.CSSProperties = { minHeight: '100svh', display: 'flex', flexDirection: 'column', padding: '28px 36px' }
const head: React.CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' }
const step: React.CSSProperties = { fontSize: 12.5, color: 'var(--ink-subtle)' }
const center: React.CSSProperties = { flex: 1, display: 'grid', placeItems: 'center', padding: '20px 0' }
const h1: React.CSSProperties = { fontSize: 'clamp(28px, 3.2vw, 36px)', fontWeight: 600, letterSpacing: '-0.035em', lineHeight: 1.1 }
const sub: React.CSSProperties = { fontSize: 15, lineHeight: 1.55, color: 'var(--ink-muted)', maxWidth: '58ch' }
