'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Logo from '@/components/Logo'
import PlatformIcon from '@/components/PlatformIcon'
import PostPreview from '@/components/PostPreview'
import { platform } from '@/lib/platforms'
import { readBrand } from '@/lib/client-store'
import type { Brand } from '@/lib/data'

type Slot = {
  id: string
  text: string
  dueAt: string
  service: string
  channelName: string
  status: string
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

/**
 * The month, as a calendar rather than a list.
 *
 * The week screen answers "is this week right". This answers "does the month have
 * a shape" — where the gaps are, whether one channel is carrying everything, and
 * whether anything lands on a day it should not.
 */
export default function Calendar() {
  const router = useRouter()
  const [brand, setBrand] = useState<Brand | null>(null)
  const [cursor, setCursor] = useState(() => {
    const d = new Date()
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })
  const [selected, setSelected] = useState<string | null>(null)

  useEffect(() => {
    const cached = readBrand()
    if (cached) setBrand(cached)
    fetch('/api/brand', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((b) => b && setBrand(b))
      .catch(() => {})
  }, [])

  const channelById = useMemo(() => {
    const m = new Map<string, { service: string; name: string }>()
    brand?.channels.forEach((c) => m.set(c.id, { service: c.service, name: c.name }))
    return m
  }, [brand])

  const slots: Slot[] = useMemo(() => {
    const history = (brand?.posts ?? [])
      .filter((p) => p.dueAt)
      .map((p) => {
        const ch = channelById.get(p.channelId)
        return {
          id: p.id,
          text: p.text,
          dueAt: p.dueAt as string,
          service: ch?.service ?? '',
          channelName: ch?.name ?? brand?.orgName ?? '',
          status: p.status,
        }
      })

    // The week just planned, so the calendar shows what is coming and not only what
    // has happened. It lives in local storage because a demo plan never reaches Buffer.
    let planned: Slot[] = []
    try {
      const raw = localStorage.getItem('gr-week-drafts')
      if (raw) {
        const parsed = JSON.parse(raw) as Array<{
          id: string
          text: string
          dueAt: string
          service: string
          channelName: string
        }>
        planned = parsed.map((d) => ({
          id: `planned-${d.id}`,
          text: d.text,
          dueAt: d.dueAt,
          service: d.service,
          channelName: d.channelName,
          status: 'planned',
        }))
      }
    } catch {
      /* a broken entry should not take the calendar down */
    }

    const seen = new Set(history.map((h) => h.id))
    return [...history, ...planned.filter((p) => !seen.has(p.id))]
  }, [brand, channelById])

  const byDay = useMemo(() => {
    const m = new Map<string, Slot[]>()
    slots.forEach((s) => {
      const d = new Date(s.dueAt)
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
      const arr = m.get(key) ?? []
      arr.push(s)
      m.set(key, arr)
    })
    m.forEach((v) => v.sort((a, b) => +new Date(a.dueAt) - +new Date(b.dueAt)))
    return m
  }, [slots])

  const grid = useMemo(() => buildMonth(cursor), [cursor])
  const today = new Date()
  const monthLabel = cursor.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
  const monthCount = grid
    .filter((c) => c.inMonth)
    .reduce((n, c) => n + (byDay.get(c.key)?.length ?? 0), 0)

  const selectedSlot = selected ? slots.find((s) => s.id === selected) ?? null : null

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
            { l: 'Pillars', href: '/pillars' },
          ].map((n) => (
            <a
              key={n.href}
              href={n.href}
              style={{
                fontSize: 12.5,
                fontWeight: 600,
                padding: '6px 12px',
                borderRadius: 100,
                color: n.href === '/calendar' ? 'var(--accent-ink)' : 'var(--ink-muted)',
                background: n.href === '/calendar' ? 'var(--accent)' : 'transparent',
              }}
            >
              {n.l}
            </a>
          ))}
        </nav>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            className="btn-ghost"
            onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
            aria-label="Previous month"
            style={navBtn}
          >
            ‹
          </button>
          <button
            className="btn-ghost"
            onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
            aria-label="Next month"
            style={navBtn}
          >
            ›
          </button>
        </div>
      </header>

      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: selectedSlot ? 'minmax(0,1fr) 400px' : '1fr', minHeight: 0 }}>
        <section style={{ padding: '22px 28px 28px', display: 'flex', flexDirection: 'column', gap: 16, minHeight: 0 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
            <h1 style={{ fontSize: 30, fontWeight: 600, letterSpacing: '-0.035em' }}>{monthLabel}</h1>
            <span style={{ fontSize: 12.5, color: 'var(--ink-subtle)' }}>
              {monthCount} {monthCount === 1 ? 'post' : 'posts'}
            </span>
          </div>

          {/* The weekday header is its own row, not the first row of the date grid. */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0,1fr))', gap: 6 }}>
            {WEEKDAYS.map((d) => (
              <div key={d} style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '.07em', color: 'var(--ink-subtle)', textTransform: 'uppercase', padding: '0 4px 2px' }}>
                {d}
              </div>
            ))}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, minmax(0,1fr))',
              gridAutoRows: 'minmax(104px, 124px)',
              alignContent: 'start',
              gap: 6,
            }}
          >
            {grid.map((cell, i) => {
              const items = byDay.get(cell.key) ?? []
              const isToday =
                cell.date.getDate() === today.getDate() &&
                cell.date.getMonth() === today.getMonth() &&
                cell.date.getFullYear() === today.getFullYear()
              return (
                <div
                  key={cell.key}
                  className="cal-cell"
                  style={{
                    minHeight: 0,
                    borderRadius: 12,
                    padding: '8px 8px 7px',
                    background: cell.inMonth
                      ? 'var(--surface)'
                      : 'color-mix(in srgb, var(--surface) 40%, transparent)',
                    border: isToday ? '1px solid var(--accent)' : '1px solid transparent',
                    opacity: cell.inMonth ? 1 : 0.38,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                    animation: `rise 320ms cubic-bezier(.2,.7,.3,1) both`,
                    animationDelay: `${Math.min(i * 7, 240)}ms`,
                  }}
                >
                  <div
                    style={{
                      fontSize: 11.5,
                      fontWeight: isToday ? 700 : 500,
                      color: isToday ? 'var(--accent)' : 'var(--ink-subtle)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    {cell.date.getDate()}
                  </div>

                  {items.slice(0, 3).map((s) => (
                    <button
                      key={s.id}
                      onClick={() => setSelected(s.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 5,
                        textAlign: 'left',
                        background: 'var(--surface-2)',
                        border: '1px solid transparent',
                        borderRadius: 7,
                        padding: '3px 6px',
                        fontSize: 10.5,
                        color: 'var(--ink-muted)',
                        lineHeight: 1.3,
                        overflow: 'hidden',
                        whiteSpace: 'nowrap',
                        textOverflow: 'ellipsis',
                        transition: 'transform 120ms ease, border-color 120ms ease',
                      }}
                      title={s.text}
                    >
                      <PlatformIcon service={s.service} size={10} />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.text}</span>
                    </button>
                  ))}
                  {items.length > 3 && (
                    <span style={{ fontSize: 10, color: 'var(--ink-subtle)', paddingLeft: 6 }}>
                      +{items.length - 3} more
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        </section>

        {selectedSlot && (
          <aside
            style={{
              borderLeft: '1px solid var(--line)',
              padding: '22px',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              overflowY: 'auto',
              animation: 'slide 220ms cubic-bezier(.2,.7,.3,1) both',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <PlatformIcon service={selectedSlot.service} size={14} />
              <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-subtle)' }}>
                {platform(selectedSlot.service).label} ·{' '}
                {new Date(selectedSlot.dueAt).toLocaleDateString('en-GB', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                })}
              </span>
              <button
                onClick={() => setSelected(null)}
                style={{ marginLeft: 'auto', background: 'none', border: 0, color: 'var(--ink-subtle)', fontSize: 18, lineHeight: 1 }}
                aria-label="Close"
              >
                ×
              </button>
            </div>
            <PostPreview
              service={selectedSlot.service}
              channelName={selectedSlot.channelName}
              text={selectedSlot.text}
              dueAt={selectedSlot.dueAt}
            />
            <div style={{ fontSize: 12, color: 'var(--ink-subtle)' }}>
              {selectedSlot.status === 'sent' ? 'Published' : selectedSlot.status}
            </div>
          </aside>
        )}
      </div>

      <style>{`
        @keyframes rise { from { opacity: 0; transform: translateY(10px) } to { opacity: 1; transform: none } }
        @keyframes slide { from { opacity: 0; transform: translateX(12px) } to { opacity: 1; transform: none } }
        .cal-cell button:hover { transform: translateY(-1px); border-color: var(--line) }
        @media (prefers-reduced-motion: reduce) { * { animation: none !important } }
      `}</style>
    </main>
  )
}

function buildMonth(cursor: Date) {
  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1)
  const startOffset = (first.getDay() + 6) % 7 // Monday-first
  const start = new Date(first)
  start.setDate(start.getDate() - startOffset)

  const cells: Array<{ date: Date; key: string; inMonth: boolean }> = []
  for (let i = 0; i < 42; i++) {
    const d = new Date(start)
    d.setDate(start.getDate() + i)
    cells.push({
      date: d,
      key: `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`,
      inMonth: d.getMonth() === cursor.getMonth(),
    })
  }
  // Trim a trailing all-out-of-month week so the grid does not end in dead space.
  while (cells.length > 35 && cells.slice(-7).every((c) => !c.inMonth)) cells.splice(-7)
  return cells
}

const navBtn: React.CSSProperties = {
  width: 32,
  height: 32,
  borderRadius: 8,
  display: 'grid',
  placeItems: 'center',
  fontSize: 15,
}
