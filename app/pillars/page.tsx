'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import StepShell from '@/components/StepShell'
import { ensureBrand, mixOf, readBrand, suggestedPillars, type MixSlice } from '@/lib/client-store'
import type { Brand } from '@/lib/data'
import { pillarsFor, type AccountBrief } from '@/lib/seed'

const WORDS: Record<number, string> = { 1: 'One', 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six' }

export default function Pillars() {
  const router = useRouter()
  const [mix, setMix] = useState<MixSlice[] | null>(null)
  const [brandBrief, setBrandBrief] = useState<AccountBrief | null>(null)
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
      setBrandBrief(brand.brief)
      try {
        setInWorkspace(localStorage.getItem('gr-onboarded') === '1')
      } catch {
        /* stays in setup mode */
      }
      setIsClient(brand.accountType === 'client')

      let saved: string | null = null
      try {
        saved = localStorage.getItem('gr-pillars')
      } catch {
        /* storage may be blocked; fall through to the computed split */
      }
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
    try {
      localStorage.setItem('gr-pillars', JSON.stringify(withPct))
    } catch {
      /* applies for this visit */
    }
    // Sync edited pillars back into gr-brief so /week and /api/plan receive them.
    try {
      const rawBrief = localStorage.getItem('gr-brief')
      const baseBrief = rawBrief
        ? (JSON.parse(rawBrief) as AccountBrief & Record<string, unknown>)
        : brandBrief
      if (baseBrief) {
        localStorage.setItem(
          'gr-brief',
          JSON.stringify({
            ...baseBrief,
            pillars: withPct,
          }),
        )
      }
    } catch {
      /* applies for this visit */
    }
  }

  function rename(i: number, name: string) {
    if (!mix) return
    const trimmed = name.trim()
    if (!trimmed) {
      setEditing(null)
      return
    }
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
    if (!trimmed) {
      setAdding(false)
      return
    }
    persist([...mix, { pillar: trimmed, count: 0, pct: 0 }])
    setAdding(false)
  }

  return (
    <StepShell step="Step 2 of 3" width={720}>
      <style>{`
        .gr-pillar-name {
          min-width: 0;
          flex: 1 1 auto;
          background: transparent;
          border: 0;
          padding: 2px 4px;
          margin: -2px -4px;
          border-radius: var(--gr-r-in);
          color: var(--ink);
          font-size: 14.5px;
          font-weight: 600;
          letter-spacing: -0.01em;
          text-align: left;
          transition: background-color 140ms var(--gr-ease);
        }
        .gr-pillar-name:hover {
          background: var(--gr-lift-2);
        }
        .gr-pillar-rm {
          width: 28px;
          height: 28px;
          flex: 0 0 auto;
          display: grid;
          place-items: center;
          border: 0;
          border-radius: var(--gr-r-ctl);
          background: transparent;
          color: var(--ink-subtle);
          font-size: 16px;
          line-height: 1;
          transition: background-color 140ms var(--gr-ease), color 140ms var(--gr-ease);
        }
        .gr-pillar-rm:hover:not(:disabled) {
          background: var(--gr-lift-2);
          color: var(--stop);
        }
        .gr-pillar-rm:disabled {
          opacity: 0.25;
          cursor: not-allowed;
        }
        .gr-pillar-suggest {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          height: 28px;
          padding: 0 10px;
          border: 0;
          border-radius: var(--gr-r-in);
          background: color-mix(in srgb, var(--accent) 12%, transparent);
          box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--accent) 28%, transparent);
          color: var(--ink);
          font-size: 12px;
          font-weight: 600;
          transition: background-color 140ms var(--gr-ease);
        }
        .gr-pillar-suggest:hover {
          background: color-mix(in srgb, var(--accent) 20%, transparent);
        }
        .gr-pillar-add {
          width: 100%;
          text-align: left;
          background: var(--gr-lift-1);
          box-shadow: inset 0 0 0 1px var(--line);
          border: 0;
          border-radius: var(--gr-r-card);
          padding: 13px 16px;
          font-size: 13.5px;
          font-weight: 500;
          color: var(--ink-muted);
          transition: background-color 140ms var(--gr-ease), color 140ms var(--gr-ease);
        }
        .gr-pillar-add:hover {
          background: var(--gr-lift-2);
          color: var(--ink);
        }
      `}</style>

      <div>
        <h1 style={h1}>
          {mix ? `${WORDS[mix.length] ?? mix.length} pillars` : 'Your pillars'}, from what you
          already write.
        </h1>
        <p style={{ ...sub, marginTop: 10 }}>
          Click a name to rename it, or drop one. These decide the shape of every week you plan.
          {isClient ? ' A client account has no Personal pillar — a brand is not a person.' : ''}
        </p>
      </div>

      {!mix && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }} aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="skeleton"
              style={{ height: 54, borderRadius: 'var(--gr-r-card)', opacity: 1 - i * 0.15 }}
            />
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
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '13px 16px',
                  minWidth: 0,
                }}
              >
                <span
                  className="lamp"
                  aria-hidden="true"
                  style={{
                    background: 'var(--accent)',
                    opacity: Math.max(0.28, 1 - i * 0.18),
                  }}
                />
                {editing === i ? (
                  <input
                    autoFocus
                    className="gr-input"
                    defaultValue={m.pillar}
                    aria-label={`Rename ${m.pillar}`}
                    onBlur={(e) => rename(i, e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') rename(i, (e.target as HTMLInputElement).value)
                      if (e.key === 'Escape') setEditing(null)
                    }}
                    style={{
                      flex: '1 1 auto',
                      minWidth: 0,
                      padding: '5px 10px',
                      fontSize: 14.5,
                      fontWeight: 600,
                    }}
                  />
                ) : (
                  <button
                    type="button"
                    className="gr-pillar-name"
                    onClick={() => setEditing(i)}
                  >
                    {m.pillar}
                  </button>
                )}
                <span
                  style={{
                    fontSize: 12.5,
                    color: 'var(--ink-subtle)',
                    fontVariantNumeric: 'tabular-nums',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {m.count} {m.count === 1 ? 'post' : 'posts'}
                </span>
                <span
                  style={{
                    fontSize: 12.5,
                    fontWeight: 600,
                    color: 'var(--ink-muted)',
                    minWidth: 38,
                    textAlign: 'right',
                    fontVariantNumeric: 'tabular-nums',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {m.pct}%
                </span>
                <button
                  type="button"
                  className="gr-pillar-rm"
                  onClick={() => remove(i)}
                  aria-label={`Remove ${m.pillar}`}
                  disabled={mix.length <= 2}
                >
                  ×
                </button>
              </div>
            ))}

            {adding ? (
              <div className="card" style={{ display: 'flex', gap: 10, padding: '10px 12px' }}>
                <input
                  autoFocus
                  className="gr-input"
                  placeholder="Name a pillar"
                  aria-label="New pillar name"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') add((e.target as HTMLInputElement).value)
                    if (e.key === 'Escape') setAdding(false)
                  }}
                  onBlur={(e) => add(e.target.value)}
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
                        type="button"
                        className="gr-pillar-suggest"
                        onClick={() => {
                          add(s)
                          setSuggestions((prev) => prev.filter((x) => x !== s))
                        }}
                      >
                        + {s}
                      </button>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  className="gr-pillar-add"
                  onClick={() => setAdding(true)}
                >
                  + Add a pillar
                </button>
              </div>
            )}
          </div>

          <div
            aria-label="Pillar mix distribution"
            style={{
              display: 'flex',
              alignItems: 'stretch',
              height: 10,
              padding: 2,
              gap: 2,
              borderRadius: 'var(--gr-r-in)',
              background: 'var(--gr-well)',
              boxShadow: 'inset 0 0 0 1px var(--line)',
              overflow: 'hidden',
            }}
          >
            {mix
              .filter((m) => m.pct > 0)
              .map((m, i) => (
                <div
                  key={`${m.pillar}-bar-${i}`}
                  style={{
                    width: `${m.pct}%`,
                    borderRadius: 3,
                    background: 'var(--accent)',
                    opacity: Math.max(0.28, 1 - i * 0.18),
                    transition: 'width 220ms var(--gr-ease)',
                  }}
                />
              ))}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 2 }}>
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
