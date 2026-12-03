'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Countdown from '@/components/Countdown'
import PlatformIcon from '@/components/PlatformIcon'
import type { Draft } from '@/components/Preflight'
import type { Brand } from '@/lib/data'
import { platform } from '@/lib/platforms'
import {
  dateKeyInTz,
  fmtChannelTime,
  splitPostCopy,
  type NowInfo,
  type OpenSlot,
  type WeekDayInfo,
} from './WeekStrip'

type RowStatus =
  | { kind: 'removed'; label: string }
  | { kind: 'published'; label: string }
  | { kind: 'scheduled'; label: string }
  | { kind: 'approved'; label: string }
  | { kind: 'review'; label: string }
  | { kind: 'draft'; label: string }

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(totalSec / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  const s = totalSec % 60
  return [h, m, s].map((n) => String(n).padStart(2, '0')).join(':')
}

function StatusGlyph({ status }: { status: RowStatus['kind'] }) {
  if (status === 'scheduled') {
    return (
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" style={{ color: 'var(--ok)', flex: '0 0 auto' }}>
        <path d="M8 2.2 13.4 5 8 7.8 2.6 5 8 2.2Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M2.6 8.2 8 11l5.4-2.8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M2.6 11.2 8 14l5.4-2.8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }
  if (status === 'approved') {
    return (
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" style={{ flex: '0 0 auto' }}>
        <circle cx="7" cy="7" r="6" fill="var(--ok)" />
        <path
          d="M4.2 7.2 6.1 9.1 9.8 5.1"
          fill="none"
          stroke="var(--ok-ink)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    )
  }
  if (status === 'published') {
    return (
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" style={{ opacity: 0.72, flex: '0 0 auto' }}>
        <circle cx="7" cy="7" r="6" fill="var(--ok)" />
        <path
          d="M4.2 7.2 6.1 9.1 9.8 5.1"
          fill="none"
          stroke="var(--ok-ink)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    )
  }
  if (status === 'review') {
    return (
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" style={{ color: 'var(--ink)', flex: '0 0 auto' }}>
        <circle cx="7" cy="7" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.3" strokeOpacity="0.65" />
        <path d="M7 1.5a5.5 5.5 0 0 1 0 11Z" fill="currentColor" />
      </svg>
    )
  }
  if (status === 'removed') {
    return (
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" style={{ color: 'var(--stop)', flex: '0 0 auto' }}>
        <circle cx="7" cy="7" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
        <path d="M4.8 4.8l4.4 4.4M9.2 4.8l-4.4 4.4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    )
  }
  // unsent draft: dashed node
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" style={{ color: 'var(--ink-muted)', flex: '0 0 auto' }}>
      <circle cx="7" cy="7" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.3" strokeDasharray="2.3 2.1" />
    </svg>
  )
}

export default function RunningOrder({
  brand,
  weekDays,
  drafts,
  emptySlots,
  sent,
  approved,
  bufferPosts,
  removedInBuffer,
  clientNotes,
  selectedId,
  selectedDay,
  viewMode,
  weekReady,
  planning,
  brandFailed,
  nowInfo,
  confirmDelete,
  modalOpen,
  onSelectPost,
  onHoverPost,
  onRequestDelete,
  onOpenSlot,
  onPlanNextWeek,
  onPlanWithAi,
}: {
  brand: Brand | null
  weekDays: WeekDayInfo[]
  drafts: Draft[]
  emptySlots: OpenSlot[][]
  sent: Set<string>
  approved: Set<string>
  bufferPosts: Record<string, string>
  removedInBuffer: Set<string>
  clientNotes: Record<string, Array<{ id: string; authorName: string; text: string; createdAt: string }>>
  selectedId: string | null
  selectedDay: number
  viewMode: 'day' | 'week'
  weekReady: boolean
  planning: boolean
  brandFailed: { message: string; retryAt?: number } | null
  nowInfo: NowInfo | null
  confirmDelete: string | null
  modalOpen?: boolean
  onSelectPost: (draft: Draft) => void
  onHoverPost?: (draftId: string | null) => void
  onRequestDelete: (draft: Draft) => void
  onOpenSlot: (dayIndex: number, slot: OpenSlot) => void
  onPlanNextWeek: () => void
  onPlanWithAi: () => void
}) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [nowMs, setNowMs] = useState(() => Date.now())

  const channelMap = useMemo(
    () => new Map((brand?.channels ?? []).map((c) => [c.id, c])),
    [brand?.channels],
  )
  const dayIndexByKey = useMemo(() => new Map(weekDays.map((d) => [d.dateKey, d.index])), [weekDays])

  const orderedDrafts = useMemo(
    () => [...drafts].sort((a, b) => a.dueAt.localeCompare(b.dueAt)),
    [drafts],
  )

  const draftsByDay = useMemo(() => {
    const buckets: Draft[][] = [[], [], [], [], [], [], []]
    for (const d of orderedDrafts) {
      const tz = channelMap.get(d.channelId)?.timezone ?? 'UTC'
      const dk = dateKeyInTz(d.dueAt, tz)
      let idx = dayIndexByKey.get(dk)
      if (idx === undefined) idx = (new Date(d.dueAt).getDay() + 6) % 7
      if (idx >= 0 && idx < 7) buckets[idx].push(d)
    }
    return buckets
  }, [orderedDrafts, channelMap, dayIndexByKey])

  const nextFutureDraft = useMemo(
    () => orderedDrafts.find((d) => Date.parse(d.dueAt) > nowMs) ?? null,
    [orderedDrafts, nowMs],
  )

  // Live 1s ticker only when this week has a now-line and a future draft exists
  useEffect(() => {
    if (!nowInfo || !nextFutureDraft) return
    const id = window.setInterval(() => setNowMs(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [nowInfo, nextFutureDraft])

  // Keyboard shortcuts: j / ArrowDown and k / ArrowUp move selected post cleanly
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (modalOpen) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }
      const list = viewMode === 'day' ? (draftsByDay[selectedDay] ?? []) : orderedDrafts
      if (list.length === 0) return

      if (e.key === 'j' || e.key === 'ArrowDown') {
        e.preventDefault()
        const idx = selectedId ? list.findIndex((d) => d.id === selectedId) : -1
        const next = list[Math.min(list.length - 1, idx + 1)]
        if (next) onSelectPost(next)
      } else if (e.key === 'k' || e.key === 'ArrowUp') {
        e.preventDefault()
        const idx = selectedId ? list.findIndex((d) => d.id === selectedId) : list.length
        const prev = list[Math.max(0, idx - 1)]
        if (prev) onSelectPost(prev)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [modalOpen, viewMode, draftsByDay, selectedDay, orderedDrafts, selectedId, onSelectPost])

  // Scroll selected row into view smoothly when changed via keyboard or strip
  useEffect(() => {
    if (!selectedId || !scrollRef.current) return
    const row = scrollRef.current.querySelector<HTMLElement>(`[data-draft-id="${CSS.escape(selectedId)}"]`)
    if (!row) return
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    row.scrollIntoView({ block: 'nearest', behavior: reduced ? 'instant' : 'smooth' })
  }, [selectedId])

  function resolveStatus(d: Draft): RowStatus {
    const isPast = Date.parse(d.dueAt) < nowMs
    if (removedInBuffer.has(d.id)) return { kind: 'removed', label: 'Removed in Buffer' }
    if (brand?.accountType === 'personal' && sent.has(d.id)) {
      return isPast ? { kind: 'published', label: 'Published' } : { kind: 'scheduled', label: 'Scheduled' }
    }
    if (approved.has(d.id)) {
      if (bufferPosts[d.id]) {
        return isPast ? { kind: 'published', label: 'Published' } : { kind: 'scheduled', label: 'Scheduled' }
      }
      return { kind: 'approved', label: 'Approved' }
    }
    if (sent.has(d.id)) return { kind: 'review', label: 'In review' }
    return { kind: 'draft', label: 'Draft' }
  }

  if (brandFailed && !brand) {
    return (
      <div
        data-tour="running-order"
        role="alert"
        style={{
          borderRadius: 'var(--gr-r-card)',
          boxShadow: 'inset 0 0 0 1px var(--line)',
          background: 'var(--surface)',
          padding: '16px 18px',
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          maxWidth: 560,
        }}
      >
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 'var(--gr-fs-m)', fontWeight: 600 }}>
            {brandFailed.retryAt ? 'Buffer is busy' : 'Could not reach your account'}
          </div>
          <p style={{ margin: '4px 0 0', fontSize: 'var(--gr-fs-s)', color: 'var(--ink-muted)', lineHeight: 1.5 }}>
            {brandFailed.retryAt ? <Countdown retryAt={brandFailed.retryAt} /> : brandFailed.message} Your plan is safe —
            this is the read, not the work.
          </p>
        </div>
        <button type="button" className="btn-ghost" onClick={() => window.location.reload()} style={{ padding: '8px 12px' }}>
          Try again
        </button>
      </div>
    )
  }

  if (!weekReady || (planning && drafts.length === 0)) {
    return (
      <div data-tour="running-order" style={{ display: 'flex', flexDirection: 'column', gap: 10 }} aria-hidden="true">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            style={{
              height: 64,
              borderRadius: 'var(--gr-r-card)',
              background: 'var(--surface)',
              boxShadow: 'inset 0 0 0 1px var(--line)',
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              padding: '0 14px',
            }}
          >
            <span className="skeleton" style={{ width: 40, height: 12, borderRadius: 4, flex: '0 0 auto' }} />
            <span className="skeleton" style={{ width: 28, height: 28, borderRadius: '50%', flex: '0 0 auto' }} />
            <span className="skeleton" style={{ flex: 1, height: 14, maxWidth: `${68 - i * 6}%` }} />
            <span className="skeleton" style={{ width: 48, height: 36, borderRadius: 5, flex: '0 0 auto' }} />
          </div>
        ))}
      </div>
    )
  }

  const allSlotsEmpty = drafts.length === 0 && emptySlots.every((s) => s.length === 0)
  const nextCueMs = nextFutureDraft ? Math.max(0, Date.parse(nextFutureDraft.dueAt) - nowMs) : 0
  const nextCueQueued = nextFutureDraft
    ? (brand?.accountType === 'personal' && sent.has(nextFutureDraft.id)) ||
      Boolean(bufferPosts[nextFutureDraft.id]) ||
      approved.has(nextFutureDraft.id)
    : false

  return (
    <div
      ref={scrollRef}
      data-tour="running-order"
      className="gr-order"
      style={{
        flex: 1,
        minHeight: 0,
        overflowY: 'auto',
        overflowX: 'hidden',
        paddingBottom: 28,
      }}
    >
      {allSlotsEmpty && (
        <div
          style={{
            marginBottom: 12,
            padding: '14px 16px',
            borderRadius: 'var(--gr-r-card)',
            background: 'var(--gr-lift-1)',
            boxShadow: 'inset 0 0 0 1px var(--line)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <p style={{ fontSize: 'var(--gr-fs-s)', color: 'var(--ink-muted)', lineHeight: 1.5 }}>
            Every slot in this week has already passed. The next one is empty and waiting.
          </p>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn-ghost" onClick={onPlanNextWeek} style={{ padding: '7px 12px', fontSize: 'var(--gr-fs-s)' }}>
              Plan next week
            </button>
          </div>
        </div>
      )}

      {drafts.length === 0 && !allSlotsEmpty && (
        <div
          style={{
            marginBottom: 10,
            padding: '10px 14px',
            borderRadius: 'var(--gr-r-card)',
            background: 'var(--gr-lift-1)',
            boxShadow: 'inset 0 0 0 1px var(--line)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <span style={{ fontSize: 'var(--gr-fs-s)', color: 'var(--ink-muted)' }}>
            Open slots from your channel schedule. Write into any slot or let Greenroom draft the week.
          </span>
          <button type="button" className="btn" onClick={onPlanWithAi} style={{ padding: '7px 13px', fontSize: 'var(--gr-fs-s)' }}>
            Plan with AI
          </button>
        </div>
      )}

      {weekDays.map((day, dayIdx) => {
        if (viewMode === 'day' && selectedDay !== day.index) return null
        const dayDrafts = draftsByDay[day.index] ?? []
        const takenKeys = new Set(
          dayDrafts.map((d) => {
            const tz = channelMap.get(d.channelId)?.timezone ?? 'UTC'
            return `${d.channelId}:${fmtChannelTime(d.dueAt, tz)}`
          }),
        )
        const openDaySlots = (emptySlots[day.index] ?? []).filter(
          (s) => !takenKeys.has(`${s.channelId}:${s.time}`),
        )
        const isNowDay = Boolean(nowInfo && nowInfo.dayIndex === day.index)

        // Find index in dayDrafts where the now line goes (before the first future draft)
        let nowInsertAt = -1
        if (isNowDay && nowInfo) {
          const firstFuture = dayDrafts.findIndex((d) => Date.parse(d.dueAt) > nowMs)
          nowInsertAt = firstFuture >= 0 ? firstFuture : dayDrafts.length
        }

        const hasRows = dayDrafts.length > 0 || openDaySlots.length > 0 || isNowDay

        return (
          <section
            key={day.dateKey || day.index}
            aria-label={`${day.weekdayLong}, ${day.monthName} ${day.dayNum}`}
            className="gr-day"
            style={{
              display: 'grid',
              gridTemplateColumns: '76px minmax(0, 1fr)',
              padding: '6px 0',
              boxShadow: dayIdx > 0 && viewMode === 'week' ? 'inset 0 1px 0 var(--line)' : undefined,
            }}
          >
            {/* Left day gutter */}
            <div className="gr-day-label" style={{ paddingTop: 18, display: 'flex', alignItems: 'baseline', gap: 6 }}>
              <span style={{ fontSize: 'var(--gr-fs-s)', color: 'var(--ink-muted)', fontWeight: 400 }}>
                {day.dayName}
              </span>
              <span
                style={{
                  fontSize: 'var(--gr-fs-m)',
                  fontWeight: 500,
                  fontVariantNumeric: 'tabular-nums',
                  color: day.isToday ? 'var(--lamp-wait)' : day.isPast ? 'var(--ink-muted)' : 'var(--ink)',
                }}
              >
                {day.dayNum}
              </span>
            </div>

            {/* Right timeline spine + rows */}
            <div className="gr-day-rows" style={{ position: 'relative', minWidth: 0 }}>
              {hasRows && (dayDrafts.length + openDaySlots.length > 1 || (isNowDay && (dayDrafts.length > 0 || openDaySlots.length > 0))) && (
                <span aria-hidden="true" className="gr-spine" />
              )}

              {dayDrafts.length === 0 && openDaySlots.length === 0 && !isNowDay && (
                <div
                  style={{
                    height: 42,
                    display: 'flex',
                    alignItems: 'center',
                    padding: '0 12px',
                    fontSize: 'var(--gr-fs-s)',
                    color: 'var(--ink-subtle)',
                  }}
                >
                  Paused — nothing planned here
                </div>
              )}

              {dayDrafts.map((d, rowIdx) => {
                const showNowBefore = isNowDay && nowInsertAt === rowIdx
                const ch = channelMap.get(d.channelId)
                const timeStr = fmtChannelTime(d.dueAt, ch?.timezone)
                const { title, excerpt } = splitPostCopy(d.text)
                const status = resolveStatus(d)
                const isSelected = selectedId === d.id
                const isPastRow = Date.parse(d.dueAt) < nowMs && !isSelected
                const needsVisual = d.source === 'ai' && !d.imageUrl
                const notesCount = clientNotes[d.id]?.length ?? 0
                const confirming = confirmDelete === d.id

                return (
                  <div key={d.id}>
                    {showNowBefore && nowInfo && (
                      <NowLine
                        timeLabel={nowInfo.timeLabel}
                        hasFuture={Boolean(nextFutureDraft)}
                        countdown={formatCountdown(nextCueMs)}
                        notQueued={!nextCueQueued}
                      />
                    )}
                    <div
                      data-draft-id={d.id}
                      data-tour="row"
                      className={`gr-row${isSelected ? ' is-selected' : ''}${isPastRow ? ' is-past' : ''}`}
                      onMouseEnter={() => onHoverPost?.(d.id)}
                      onMouseLeave={() => onHoverPost?.(null)}
                      style={{
                        position: 'relative',
                        minHeight: 64,
                        display: 'grid',
                        gridTemplateColumns: '52px 28px minmax(0, 1fr) 48px auto auto',
                        alignItems: 'center',
                        columnGap: 14,
                        padding: '8px 12px',
                        borderRadius: 'var(--gr-r-card)',
                        background: isSelected ? 'var(--gr-selected)' : 'transparent',
                        boxShadow: isSelected
                          ? 'inset 0 0 0 1px var(--line-2), inset 0 1px 0 var(--gr-hi)'
                          : undefined,
                        transition: 'background-color 150ms var(--gr-ease), box-shadow 150ms var(--gr-ease)',
                      }}
                    >
                      {/* Main selectable area */}
                      <button
                        type="button"
                        onClick={() => onSelectPost(d)}
                        style={{
                          position: 'absolute',
                          inset: 0,
                          border: 0,
                          borderRadius: 'var(--gr-r-card)',
                          background: 'transparent',
                          zIndex: 0,
                        }}
                        aria-label={`${platform(d.service).label} post at ${timeStr}: ${title} (${status.label})`}
                        aria-current={isSelected ? 'true' : undefined}
                      />

                      {/* 1. Time */}
                      <span
                        style={{
                          position: 'relative',
                          zIndex: 1,
                          pointerEvents: 'none',
                          fontSize: 'var(--gr-fs-m)',
                          fontWeight: 500,
                          fontVariantNumeric: 'tabular-nums',
                          color: isPastRow ? 'var(--ink-muted)' : 'var(--ink)',
                        }}
                      >
                        {timeStr}
                      </span>

                      {/* 2. Channel Node */}
                      <span
                        aria-hidden="true"
                        style={{
                          position: 'relative',
                          zIndex: 1,
                          pointerEvents: 'none',
                          width: 28,
                          height: 28,
                          borderRadius: 'var(--gr-r-pill)',
                          background: 'var(--solid)',
                          boxShadow: isSelected
                            ? 'inset 0 0 0 1px var(--line-2), 0 0 0 3px var(--gr-selected)'
                            : 'inset 0 0 0 1px var(--line-2)',
                          display: 'grid',
                          placeItems: 'center',
                        }}
                      >
                        <PlatformIcon service={d.service} size={13} />
                      </span>

                      {/* 3. Title + Excerpt */}
                      <div style={{ position: 'relative', zIndex: 1, pointerEvents: 'none', minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: 'var(--gr-fs-m)',
                            fontWeight: 500,
                            lineHeight: '20px',
                            color: isPastRow ? 'var(--ink-muted)' : 'var(--ink)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {title}
                        </div>
                        <div
                          style={{
                            fontSize: 'var(--gr-fs-s)',
                            fontWeight: 400,
                            lineHeight: '18px',
                            color: 'var(--ink-muted)',
                            opacity: isPastRow ? 0.65 : 1,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {excerpt || `${d.pillar} · ${d.channelName}`}
                        </div>
                      </div>

                      {/* 4. Inline 48x36 Thumbnail or dashed + placeholder */}
                      {d.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={d.imageUrl}
                          alt=""
                          width={48}
                          height={36}
                          className="gr-row-thumb"
                          style={{
                            position: 'relative',
                            zIndex: 1,
                            pointerEvents: 'none',
                            width: 48,
                            height: 36,
                            borderRadius: 'var(--gr-r-in)',
                            objectFit: 'cover',
                            boxShadow: 'inset 0 0 0 1px var(--line)',
                            opacity: isPastRow ? 0.58 : 1,
                          }}
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            onSelectPost(d)
                          }}
                          title="Add a visual"
                          aria-label="Add a visual to this post"
                          className="gr-row-thumb gr-thumb-none"
                          style={{
                            position: 'relative',
                            zIndex: 2,
                            width: 48,
                            height: 36,
                            borderRadius: 'var(--gr-r-in)',
                            border: '1px dashed var(--line-2)',
                            background: 'var(--gr-lift-1)',
                            color: 'var(--ink-subtle)',
                            display: 'grid',
                            placeItems: 'center',
                            fontSize: 'var(--gr-fs-m)',
                            lineHeight: 1,
                          }}
                        >
                          +
                        </button>
                      )}

                      {/* 5. Honest status + optional WCAG-safe chips */}
                      <div
                        className="gr-row-status"
                        style={{
                          position: 'relative',
                          zIndex: 1,
                          pointerEvents: 'none',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'flex-end',
                          gap: 8,
                          minWidth: 0,
                        }}
                      >
                        {needsVisual && (
                          <span className="gr-chip gr-hide-narrow" data-tone="wait">
                            Needs visual
                          </span>
                        )}
                        {notesCount > 0 && (
                          <span className="gr-chip gr-hide-narrow" data-tone="wait">
                            {notesCount} {notesCount === 1 ? 'note' : 'notes'}
                          </span>
                        )}
                        <span
                          title={status.label}
                          aria-label={status.label}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 7,
                            minWidth: 0,
                          }}
                        >
                          <StatusGlyph status={status.kind} />
                          <span
                            className="gr-status-text"
                            style={{
                              fontSize: 'var(--gr-fs-s)',
                              fontWeight: 500,
                              whiteSpace: 'nowrap',
                              color:
                                status.kind === 'removed'
                                  ? 'var(--stop)'
                                  : status.kind === 'approved' || status.kind === 'scheduled'
                                    ? 'var(--ok)'
                                    : status.kind === 'review'
                                      ? 'var(--ink)'
                                      : 'var(--ink-muted)',
                            }}
                          >
                            {status.label}
                          </span>
                        </span>
                      </div>

                      {/* 6. Two-step delete / pull */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          onRequestDelete(d)
                        }}
                        aria-label={confirming ? `Confirm removing ${title}` : `Remove ${title}`}
                        title={confirming ? 'Click again to remove from week and Buffer' : 'Remove post'}
                        className={`gr-row-del${confirming ? ' is-confirming' : ''}`}
                        style={{
                          position: 'relative',
                          zIndex: 2,
                          height: 28,
                          minWidth: 28,
                          padding: confirming ? '0 10px' : '0 6px',
                          border: 0,
                          borderRadius: 'var(--gr-r-ctl)',
                          fontSize: 'var(--gr-fs-s)',
                          fontWeight: 600,
                          background: confirming ? 'var(--stop)' : 'transparent',
                          color: confirming ? 'var(--stop-ink)' : 'var(--ink-subtle)',
                          boxShadow: confirming ? undefined : 'inset 0 0 0 1px transparent',
                          transition: 'opacity 140ms var(--gr-ease), background-color 140ms var(--gr-ease)',
                        }}
                      >
                        {confirming ? 'Confirm' : '×'}
                      </button>
                    </div>
                  </div>
                )
              })}

              {/* Now line after all past rows of today */}
              {isNowDay && nowInfo && nowInsertAt === dayDrafts.length && (
                <NowLine
                  timeLabel={nowInfo.timeLabel}
                  hasFuture={Boolean(nextFutureDraft)}
                  countdown={formatCountdown(nextCueMs)}
                  notQueued={!nextCueQueued}
                />
              )}

              {/* Open schedule slots on this day */}
              {openDaySlots.map((s, k) => (
                <div
                  key={`${s.channelId}-${s.time}-${k}`}
                  className="gr-row gr-row-open"
                  style={{
                    minHeight: 48,
                    display: 'grid',
                    gridTemplateColumns: '52px 28px minmax(0, 1fr) auto',
                    alignItems: 'center',
                    columnGap: 14,
                    padding: '4px 12px',
                    borderRadius: 'var(--gr-r-card)',
                  }}
                >
                  <span
                    style={{
                      fontSize: 'var(--gr-fs-s)',
                      fontWeight: 500,
                      fontVariantNumeric: 'tabular-nums',
                      color: 'var(--ink-muted)',
                    }}
                  >
                    {s.time}
                  </span>
                  <span
                    aria-hidden="true"
                    style={{
                      position: 'relative',
                      zIndex: 1,
                      width: 28,
                      height: 28,
                      borderRadius: 'var(--gr-r-pill)',
                      background: 'var(--ground)',
                      border: '1px dashed var(--line-2)',
                      display: 'grid',
                      placeItems: 'center',
                    }}
                  >
                    <PlatformIcon service={s.service} size={13} />
                  </span>
                  <span style={{ fontSize: 'var(--gr-fs-m)', color: 'var(--ink-muted)', fontWeight: 400, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    Open slot on {platform(s.service).label}
                  </span>
                  <button
                    type="button"
                    data-tour="add"
                    className="btn-ghost"
                    onClick={() => onOpenSlot(day.index, s)}
                    style={{
                      height: 28,
                      padding: '0 10px',
                      fontSize: 'var(--gr-fs-s)',
                      borderRadius: 'var(--gr-r-ctl)',
                      background: 'var(--gr-lift-1)',
                    }}
                  >
                    + Write a post
                  </button>
                </div>
              ))}
            </div>
          </section>
        )
      })}

      <style>{`
        .gr-spine {
          position: absolute;
          left: 91.5px;
          top: 24px;
          bottom: 24px;
          width: 1px;
          background: var(--line-2);
          pointer-events: none;
          z-index: 0;
        }
        .gr-row:hover {
          background: var(--gr-lift-1) !important;
        }
        .gr-row.is-selected:hover {
          background: var(--gr-selected) !important;
        }
        .gr-row-del {
          opacity: 0;
        }
        .gr-row:hover .gr-row-del,
        .gr-row.is-selected .gr-row-del,
        .gr-row-del:focus-visible,
        .gr-row-del.is-confirming {
          opacity: 1;
        }
        .gr-row-del:not(.is-confirming):hover {
          color: var(--stop) !important;
          background: var(--gr-lift-2) !important;
        }
        .gr-now-lamp {
          width: 9px;
          height: 9px;
          border-radius: var(--gr-r-pill);
          background: var(--lamp-wait);
          box-shadow:
            0 0 0 4px var(--ground),
            0 0 0 5px color-mix(in srgb, var(--lamp-wait) 25%, transparent),
            0 0 14px 2px color-mix(in srgb, var(--lamp-wait) 48%, transparent);
          animation: gr-now-breathe 2.8s ease-in-out infinite;
        }
        @keyframes gr-now-breathe {
          0%, 100% {
            box-shadow:
              0 0 0 4px var(--ground),
              0 0 0 5px color-mix(in srgb, var(--lamp-wait) 25%, transparent),
              0 0 14px 2px color-mix(in srgb, var(--lamp-wait) 48%, transparent);
          }
          50% {
            box-shadow:
              0 0 0 4px var(--ground),
              0 0 0 5px color-mix(in srgb, var(--lamp-wait) 15%, transparent),
              0 0 6px 0 color-mix(in srgb, var(--lamp-wait) 22%, transparent);
          }
        }
        @media (hover: none) {
          .gr-row-del { opacity: 1; }
        }
        @media (max-width: 1180px) {
          .gr-status-text {
            font-size: 0 !important;
            width: 0;
            overflow: hidden;
          }
          .gr-hide-narrow {
            display: none !important;
          }
          .gr-row-thumb {
            width: 40px !important;
            height: 32px !important;
          }
          .gr-row {
            grid-template-columns: 46px 28px minmax(0, 1fr) 40px auto auto !important;
            column-gap: 10px !important;
          }
          .gr-now-row {
            grid-template-columns: 46px 28px minmax(0, 1fr) auto !important;
            column-gap: 10px !important;
            padding: 0 12px !important;
          }
          .gr-spine {
            left: 81.5px;
          }
        }
        @media (max-width: 600px) {
          .gr-day {
            grid-template-columns: 1fr !important;
            gap: 2px;
          }
          .gr-day-label {
            padding: 8px 6px 2px !important;
          }
          .gr-row {
            grid-template-columns: 42px 24px minmax(0, 1fr) 36px auto auto !important;
            column-gap: 8px !important;
            padding: 8px 6px !important;
          }
          .gr-now-row {
            grid-template-columns: 42px 24px minmax(0, 1fr) auto !important;
            column-gap: 8px !important;
            padding: 0 6px !important;
          }
          .gr-row-thumb {
            width: 36px !important;
            height: 30px !important;
          }
          .gr-spine {
            left: 67.5px;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .gr-now-lamp {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  )
}

function NowLine({
  timeLabel,
  hasFuture,
  countdown,
  notQueued,
}: {
  timeLabel: string
  hasFuture: boolean
  countdown: string
  notQueued: boolean
}) {
  return (
    <div
      className="gr-now-row"
      style={{
        position: 'relative',
        zIndex: 1,
        height: 36,
        display: 'grid',
        gridTemplateColumns: '52px 28px minmax(0, 1fr) auto',
        alignItems: 'center',
        columnGap: 14,
        padding: '0 12px',
      }}
    >
      <span
        style={{
          fontSize: 'var(--gr-fs-m)',
          fontWeight: 500,
          fontVariantNumeric: 'tabular-nums',
          color: 'var(--lamp-wait)',
        }}
      >
        {timeLabel}
      </span>
      <span style={{ display: 'grid', placeItems: 'center' }} aria-hidden="true">
        <span className="gr-now-lamp" />
      </span>
      <span
        aria-hidden="true"
        style={{
          height: 1,
          background: 'linear-gradient(90deg, var(--lamp-wait) 0%, color-mix(in srgb, var(--lamp-wait) 20%, transparent) 100%)',
          opacity: 0.78,
        }}
      />
      {hasFuture ? (
        <span
          style={{
            fontSize: 'var(--gr-fs-s)',
            color: 'var(--ink-muted)',
            fontVariantNumeric: 'tabular-nums',
            whiteSpace: 'nowrap',
          }}
        >
          {notQueued ? 'Not queued yet · ' : ''}
          Next cue in {countdown}
        </span>
      ) : (
        <span style={{ fontSize: 'var(--gr-fs-s)', color: 'var(--ink-muted)', whiteSpace: 'nowrap' }}>
          Now
        </span>
      )}
    </div>
  )
}
