'use client'

import { useEffect, useState } from 'react'
import { mixOf, suggestedPillars, type MixSlice } from '@/lib/client-store'
import type { Brand } from '@/lib/data'
import { pillarsFor, type AccountBrief } from '@/lib/seed'

export default function PillarsEditor({
  brand,
  onSaved,
}: {
  brand: Brand
  onSaved?: () => void
}) {
  const [mix, setMix] = useState<MixSlice[]>([])
  const [editing, setEditing] = useState<number | null>(null)
  const [adding, setAdding] = useState(false)
  const [suggestions, setSuggestions] = useState<string[]>([])

  useEffect(() => {
    let saved: string | null = null
    try {
      saved = localStorage.getItem('gr-pillars')
    } catch {
      /* storage may be blocked */
    }
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as MixSlice[]
        const allowed = pillarsFor(brand.accountType) as string[]
        const kept = parsed.filter((p) => allowed.includes(p.pillar) || !['Personal'].includes(p.pillar))
        if (Array.isArray(kept) && kept.length) {
          setMix(kept)
          setSuggestions(suggestedPillars(brand).filter((s) => !kept.some((k) => k.pillar === s)))
          return
        }
      } catch {
        /* fall through */
      }
    }
    const initial = mixOf(brand)
    setMix(initial)
    setSuggestions(suggestedPillars(brand))
  }, [brand])

  function persist(next: MixSlice[]) {
    const total = next.reduce((n, m) => n + m.count, 0) || 1
    const withPct = next.map((m) => ({ ...m, pct: Math.round((m.count / total) * 100) }))
    setMix(withPct)
    setSuggestions(suggestedPillars(brand).filter((s) => !withPct.some((k) => k.pillar === s)))
    try {
      localStorage.setItem('gr-pillars', JSON.stringify(withPct))
    } catch {
      /* applies for this visit */
    }
    try {
      const rawBrief = localStorage.getItem('gr-brief')
      const baseBrief = rawBrief
        ? (JSON.parse(rawBrief) as AccountBrief & Record<string, unknown>)
        : brand.brief
      if (baseBrief) {
        localStorage.setItem('gr-brief', JSON.stringify({ ...baseBrief, pillars: withPct }))
      }
    } catch {
      /* applies for this visit */
    }
    onSaved?.()
  }

  function rename(i: number, name: string) {
    const trimmed = name.trim()
    if (!trimmed) {
      setEditing(null)
      return
    }
    persist(mix.map((m, idx) => (idx === i ? { ...m, pillar: trimmed } : m)))
    setEditing(null)
  }

  function remove(i: number) {
    if (mix.length <= 2) return
    persist(mix.filter((_, idx) => idx !== i))
  }

  function add(name: string) {
    const trimmed = name.trim()
    if (!trimmed) {
      setAdding(false)
      return
    }
    persist([...mix, { pillar: trimmed, count: 0, pct: 0 }])
    setAdding(false)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {mix.map((m, i) => (
          <div
            key={`${m.pillar}-${i}`}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '10px 12px',
              borderRadius: 'var(--gr-r-in)',
              background: 'var(--gr-lift-1)',
              boxShadow: 'inset 0 0 0 1px var(--line)',
              minWidth: 0,
            }}
          >
            <span
              className="lamp"
              aria-hidden="true"
              style={{ background: 'var(--accent)', opacity: Math.max(0.28, 1 - i * 0.18) }}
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
                style={{ flex: '1 1 auto', minWidth: 0, padding: '4px 8px', fontSize: 13.5, fontWeight: 600 }}
              />
            ) : (
              <button
                type="button"
                onClick={() => setEditing(i)}
                style={{
                  flex: '1 1 auto',
                  minWidth: 0,
                  textAlign: 'left',
                  background: 'transparent',
                  border: 0,
                  padding: '2px 4px',
                  borderRadius: 'var(--gr-r-in)',
                  color: 'var(--ink)',
                  fontSize: 13.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {m.pillar}
              </button>
            )}
            <span style={{ fontSize: 12, color: 'var(--ink-subtle)', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
              {m.count} {m.count === 1 ? 'post' : 'posts'} · {m.pct}%
            </span>
            <button
              type="button"
              aria-label={`Remove ${m.pillar}`}
              disabled={mix.length <= 2}
              onClick={() => remove(i)}
              style={{
                width: 26,
                height: 26,
                display: 'grid',
                placeItems: 'center',
                border: 0,
                borderRadius: 'var(--gr-r-ctl)',
                background: 'transparent',
                color: 'var(--ink-subtle)',
                fontSize: 15,
                cursor: mix.length <= 2 ? 'not-allowed' : 'pointer',
                opacity: mix.length <= 2 ? 0.25 : 1,
              }}
            >
              ×
            </button>
          </div>
        ))}
      </div>

      {adding ? (
        <input
          autoFocus
          className="gr-input"
          placeholder="New pillar name, then press Enter"
          aria-label="New pillar name"
          onBlur={(e) => add(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') add((e.target as HTMLInputElement).value)
            if (e.key === 'Escape') setAdding(false)
          }}
          style={{ padding: '8px 12px', fontSize: 13.5 }}
        />
      ) : (
        <button
          type="button"
          className="btn-ghost"
          onClick={() => setAdding(true)}
          style={{ alignSelf: 'flex-start', padding: '6px 12px', fontSize: 13 }}
        >
          + Add a pillar
        </button>
      )}

      {suggestions.length > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 12, color: 'var(--ink-subtle)' }}>Suggested:</span>
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              className="gr-chip"
              onClick={() => add(s)}
              style={{ cursor: 'pointer', border: 0 }}
            >
              + {s}
            </button>
          ))}
        </div>
      )}

      {mix.length > 0 && (
        <div
          aria-hidden="true"
          style={{
            display: 'flex',
            height: 6,
            borderRadius: 999,
            overflow: 'hidden',
            background: 'var(--gr-well)',
            gap: 2,
          }}
        >
          {mix.map((m, i) => (
            <div
              key={`${m.pillar}-bar-${i}`}
              style={{
                width: `${Math.max(m.pct, 4)}%`,
                background: 'var(--accent)',
                opacity: Math.max(0.28, 1 - i * 0.18),
              }}
            />
          ))}
        </div>
      )}
    </div>
  )
}
