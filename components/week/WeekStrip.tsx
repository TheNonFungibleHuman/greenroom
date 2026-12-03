'use client'

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import PlatformIcon from '@/components/PlatformIcon'
import type { Draft } from '@/components/Preflight'
import type { Channel } from '@/lib/buffer'
import { platform } from '@/lib/platforms'
import { partsIn } from '@/lib/tz'

export type WeekDayInfo = {
  index: number
  dayName: string
  dayNum: number
  isToday: boolean
  isPast: boolean
  dateKey: string
  monthName: string
  weekdayLong: string
}

export type NowInfo = {
  dayIndex: number
  minuteOfDay: number
  timeLabel: string
  nowMs: number
}

export type OpenSlot = {
  channelId: string
  service: string
  time: string
}

export function dateKeyInTz(at: Date | string, tz = 'UTC'): string {
  const d = typeof at === 'string' ? new Date(at) : at
  if (Number.isNaN(d.getTime())) return ''
  try {
    const p = partsIn(tz, d)
    return `${p.year}-${String(p.monthIndex + 1).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`
  } catch {
    return d.toISOString().slice(0, 10)
  }
}

export function minuteOfDayInTz(iso: string, tz = 'UTC'): number {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return 9 * 60
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: tz,
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
    }).formatToParts(d)
    const h = Number(parts.find((p) => p.type === 'hour')?.value ?? 9) % 24
    const m = Number(parts.find((p) => p.type === 'minute')?.value ?? 0)
    return h * 60 + m
  } catch {
    return d.getHours() * 60 + d.getMinutes()
  }
}

export function fmtChannelTime(iso: string, tz: string | undefined): string {
  try {
    return new Date(iso).toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: tz,
    })
  } catch {
    return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  }
}

export function splitPostCopy(text: string): { title: string; excerpt: string } {
  const clean = text.trim().replace(/\s+/g, ' ')
  if (!clean) return { title: 'Untitled draft', excerpt: '' }
  const lineBreak = text.trim().indexOf('\n')
  if (lineBreak > 0 && lineBreak <= 72) {
    return {
      title: text.trim().slice(0, lineBreak).trim(),
      excerpt: text.trim().slice(lineBreak + 1).trim().replace(/\s+/g, ' '),
    }
  }
  const sentenceMatch = clean.match(/^(.{16,74}?[.!?])(?:\s+(.+))?$/)
  if (sentenceMatch) {
    return {
      title: sentenceMatch[1],
      excerpt: sentenceMatch[2] ?? '',
    }
  }
  if (clean.length <= 68) return { title: clean, excerpt: '' }
  const cut = clean.lastIndexOf(' ', 66)
  const idx = cut > 24 ? cut : 66
  return {
    title: `${clean.slice(0, idx)}…`,
    excerpt: clean.slice(idx).trim(),
  }
}

type StripPin = {
  id: string
  kind: 'draft' | 'slot'
  dayIndex: number
  minuteOfDay: number
  x: number
  timeLabel: string
  service: string
  channelName: string
  title: string
  imageUrl?: string
  status: 'draft' | 'review' | 'approved' | 'removed' | 'slot'
  draft?: Draft
  slot?: OpenSlot
}

type Readout = {
  pin: StripPin
  x: number
}

const STRIP_H = 84

export default function WeekStrip({
  weekDays,
  drafts,
  emptySlots,
  channels,
  sent,
  approved,
  removedInBuffer,
  selectedDay,
  selectedId,
  hoveredId,
  viewMode,
  nowInfo,
  onSelectDay,
  onSelectPost,
  onOpenSlot,
  onHoverPost,
}: {
  weekDays: WeekDayInfo[]
  drafts: Draft[]
  emptySlots: OpenSlot[][]
  channels: Channel[]
  sent: Set<string>
  approved: Set<string>
  removedInBuffer: Set<string>
  selectedDay: number
  selectedId: string | null
  hoveredId: string | null
  viewMode: 'day' | 'week'
  nowInfo: NowInfo | null
  onSelectDay: (dayIndex: number) => void
  onSelectPost: (draft: Draft) => void
  onOpenSlot: (dayIndex: number, slot: OpenSlot) => void
  onHoverPost?: (draftId: string | null) => void
}) {
  const rawId = useId().replace(/:/g, '')
  const focusGradId = `gr-focus-${rawId}`
  const stemGradId = `gr-stem-${rawId}`

  const stripRef = useRef<HTMLDivElement>(null)
  const tickRefs = useRef<Array<SVGRectElement | null>>([])
  const lamplightRef = useRef<SVGEllipseElement>(null)
  const popRef = useRef<HTMLDivElement>(null)

  const [width, setWidth] = useState(880)
  const [readout, setReadout] = useState<Readout | null>(null)
  const [popData, setPopData] = useState<Readout | null>(null)
  const [popOpen, setPopOpen] = useState(false)
  const [popWidth, setPopWidth] = useState(280)
  const popExitTimer = useRef<number | null>(null)
  const popRaf = useRef<number>(0)

  const reducedMotion = useRef(false)
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    reducedMotion.current = mq.matches
    const onChange = (e: MediaQueryListEvent) => {
      reducedMotion.current = e.matches
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    const el = stripRef.current
    if (!el) return
    const measure = () => {
      const next = el.clientWidth
      if (next > 0) setWidth(next)
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const channelMap = useMemo(() => new Map(channels.map((c) => [c.id, c])), [channels])
  const dayIndexByKey = useMemo(() => new Map(weekDays.map((d) => [d.dateKey, d.index])), [weekDays])

  const cw = width / 7
  const pad = Math.min(12, cw * 0.14)
  const base = STRIP_H - 12
  const pinTop = STRIP_H - 40

  const xFor = useCallback(
    (dayIndex: number, minute: number) => dayIndex * cw + pad + (Math.max(0, Math.min(1440, minute)) / 1440) * Math.max(8, cw - 2 * pad),
    [cw, pad],
  )

  const pins = useMemo<StripPin[]>(() => {
    const list: StripPin[] = []
    const occupiedKeys = new Set<string>()

    for (const d of drafts) {
      const ch = channelMap.get(d.channelId)
      const tz = ch?.timezone ?? 'UTC'
      const dk = dateKeyInTz(d.dueAt, tz)
      let dayIndex = dayIndexByKey.get(dk)
      if (dayIndex === undefined) {
        const dt = new Date(d.dueAt)
        dayIndex = (dt.getDay() + 6) % 7
      }
      const minuteOfDay = minuteOfDayInTz(d.dueAt, tz)
      const timeLabel = fmtChannelTime(d.dueAt, tz)
      occupiedKeys.add(`${dayIndex}:${d.channelId}:${timeLabel}`)

      const isOver = d.chars > d.limit
      let status: StripPin['status'] = 'draft'
      if (removedInBuffer.has(d.id) || isOver) status = 'removed'
      else if (approved.has(d.id) || sent.has(d.id)) {
        status = approved.has(d.id) ? 'approved' : 'review'
      }

      const { title } = splitPostCopy(d.text)
      list.push({
        id: d.id,
        kind: 'draft',
        dayIndex,
        minuteOfDay,
        x: xFor(dayIndex, minuteOfDay),
        timeLabel,
        service: d.service,
        channelName: d.channelName,
        title,
        imageUrl: d.imageUrl,
        status,
        draft: d,
      })
    }

    emptySlots.forEach((slots, dayIndex) => {
      for (const s of slots) {
        const key = `${dayIndex}:${s.channelId}:${s.time}`
        if (occupiedKeys.has(key)) continue
        const [h, m] = s.time.split(':').map(Number)
        const minuteOfDay = (Number.isFinite(h) ? h : 9) * 60 + (Number.isFinite(m) ? m : 0)
        const ch = channelMap.get(s.channelId)
        list.push({
          id: `slot-${dayIndex}-${s.channelId}-${s.time}`,
          kind: 'slot',
          dayIndex,
          minuteOfDay,
          x: xFor(dayIndex, minuteOfDay),
          timeLabel: s.time,
          service: s.service,
          channelName: ch?.name ?? platform(s.service).label,
          title: `Open slot on ${platform(s.service).label}`,
          status: 'slot',
          slot: s,
        })
      }
    })

    return list.sort((a, b) => a.dayIndex - b.dayIndex || a.minuteOfDay - b.minuteOfDay)
  }, [drafts, emptySlots, channelMap, dayIndexByKey, xFor, approved, sent, removedInBuffer])

  const pinsByDay = useMemo(() => {
    const map: StripPin[][] = [[], [], [], [], [], [], []]
    for (const p of pins) {
      if (p.dayIndex >= 0 && p.dayIndex < 7) map[p.dayIndex].push(p)
    }
    return map
  }, [pins])

  const ticks = useMemo(() => {
    const out: Array<{
      index: number
      day: number
      hour: number
      x: number
      baseH: number
      baseOp: number
      beat: number
    }> = []
    for (let day = 0; day < 7; day++) {
      const dayPins = pinsByDay[day]
      for (let hour = 0; hour < 24; hour++) {
        const min = hour * 60 + 30
        const daylight = Math.max(0, Math.sin((Math.PI * (hour - 5)) / 16))
        let nearby = 0
        for (const p of dayPins) {
          const dt = (min - p.minuteOfDay) / 145
          nearby = Math.max(nearby, Math.exp(-0.5 * dt * dt))
        }
        const baseH = 4 + Math.round(daylight * 3 + nearby * 8) + (hour % 6 === 0 ? 1 : 0)
        const baseOp = 0.14 + 0.10 * daylight + nearby * 0.22
        out.push({
          index: day * 24 + hour,
          day,
          hour,
          x: xFor(day, min),
          baseH,
          baseOp,
          beat: day * 37 + hour * 2,
        })
      }
    }
    return out
  }, [pinsByDay, xFor])

  // Pointer lens spring (60fps rAF loop, settles cleanly when idle)
  const lensRef = useRef({ targetX: -1, curX: -1, targetPow: 0, curPow: 0, raf: 0, lastTs: 0 })

  const stepLens = useCallback(
    (ts: number) => {
      const st = lensRef.current
      const dt = st.lastTs ? Math.min(48, ts - st.lastTs) : 16
      st.lastTs = ts

      const k = reducedMotion.current ? 1 : 1 - Math.exp(-dt / 54)
      if (st.curX < 0 && st.targetX >= 0) st.curX = st.targetX
      st.curX += (st.targetX - st.curX) * k
      st.curPow += (st.targetPow - st.curPow) * k

      const radius = Math.min(25, cw * 0.24)
      for (let i = 0; i < ticks.length; i++) {
        const rect = tickRefs.current[i]
        const t = ticks[i]
        if (!rect || !t) continue
        let boost = 0
        if (st.curPow > 0.005 && st.curX >= 0) {
          const dist = (t.x - st.curX) / Math.max(8, radius)
          boost = st.curPow * Math.exp(-0.5 * dist * dist)
        }
        const h = t.baseH + boost * 8
        const op = Math.min(0.9, t.baseOp + boost * 0.37)
        rect.setAttribute('y', String(base - h))
        rect.setAttribute('height', String(h))
        rect.setAttribute('fill-opacity', op.toFixed(3))
      }

      if (lamplightRef.current) {
        lamplightRef.current.setAttribute('cx', String(Math.max(0, st.curX)))
        lamplightRef.current.setAttribute('cy', String(base - 8))
        lamplightRef.current.style.opacity = String(st.curPow > 0.005 ? st.curPow : 0)
      }

      const settled =
        Math.abs(st.targetX - st.curX) < 0.14 && Math.abs(st.targetPow - st.curPow) < 0.008
      if (settled) {
        st.curX = st.targetX
        st.curPow = st.targetPow
        st.raf = 0
        st.lastTs = 0
        return
      }
      st.raf = requestAnimationFrame(stepLens)
    },
    [base, cw, ticks],
  )

  const pokeLens = useCallback(
    (targetX: number, targetPow: number) => {
      const st = lensRef.current
      st.targetX = targetX
      st.targetPow = targetPow
      if (!st.raf) {
        st.lastTs = 0
        st.raf = requestAnimationFrame(stepLens)
      }
    },
    [stepLens],
  )

  useEffect(() => {
    const st = lensRef.current
    return () => {
      if (st.raf) cancelAnimationFrame(st.raf)
    }
  }, [])

  // Esc dismisses readout popover
  useEffect(() => {
    if (!readout) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setReadout(null)
        pokeLens(lensRef.current.curX, 0)
        onHoverPost?.(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [readout, pokeLens, onHoverPost])

  // Measure readout popover width for accurate horizontal clamping
  useEffect(() => {
    if (popRef.current) {
      const w = popRef.current.offsetWidth
      if (w > 0) setPopWidth(w)
    }
  }, [popData?.pin.id])

  // Origin-aware asymmetric enter (150ms) / exit (110ms) lifecycle for .cue-pop
  useEffect(() => {
    if (popExitTimer.current) {
      window.clearTimeout(popExitTimer.current)
      popExitTimer.current = null
    }
    if (popRaf.current) {
      cancelAnimationFrame(popRaf.current)
      popRaf.current = 0
    }
    if (readout) {
      setPopData(readout)
      popRaf.current = requestAnimationFrame(() => {
        setPopOpen(true)
        popRaf.current = 0
      })
    } else {
      setPopOpen(false)
      const exitMs = reducedMotion.current ? 0 : 120
      popExitTimer.current = window.setTimeout(() => {
        setPopData(null)
        popExitTimer.current = null
      }, exitMs)
    }
  }, [readout])

  useEffect(() => {
    return () => {
      if (popExitTimer.current) window.clearTimeout(popExitTimer.current)
      if (popRaf.current) cancelAnimationFrame(popRaf.current)
    }
  }, [])

  const selectedPin = useMemo(
    () => (selectedId ? pins.find((p) => p.kind === 'draft' && p.id === selectedId) ?? null : null),
    [pins, selectedId],
  )

  const peekPin = useMemo(() => {
    if (readout) return readout.pin
    if (hoveredId) return pins.find((p) => p.kind === 'draft' && p.id === hoveredId) ?? null
    return null
  }, [readout, hoveredId, pins])

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const rect = stripRef.current?.getBoundingClientRect()
    if (!rect || rect.width <= 0) return
    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left))
    pokeLens(x, 1)

    const dayIndex = Math.max(0, Math.min(6, Math.floor((x / rect.width) * 7)))
    const dayPins = pinsByDay[dayIndex]
    if (!dayPins || dayPins.length === 0) {
      setReadout(null)
      onHoverPost?.(null)
      return
    }
    let nearest = dayPins[0]
    let bestDist = Math.abs(nearest.x - x)
    for (let i = 1; i < dayPins.length; i++) {
      const dist = Math.abs(dayPins[i].x - x)
      if (dist < bestDist) {
        bestDist = dist
        nearest = dayPins[i]
      }
    }
    setReadout({ pin: nearest, x: nearest.x })
    onHoverPost?.(nearest.kind === 'draft' ? nearest.id : null)
  }

  function handlePointerLeave() {
    pokeLens(lensRef.current.curX, 0)
    setReadout(null)
    onHoverPost?.(null)
  }

  function handleColumnFocus(dayIndex: number) {
    const dayPins = pinsByDay[dayIndex]
    if (!dayPins || dayPins.length === 0) {
      setReadout(null)
      return
    }
    const first = dayPins[0]
    pokeLens(first.x, 0.85)
    setReadout({ pin: first, x: first.x })
  }

  function handleColumnClick(dayIndex: number) {
    onSelectDay(dayIndex)
    if (viewMode === 'week') {
      const firstDraft = pinsByDay[dayIndex]?.find((p) => p.kind === 'draft' && p.draft)
      if (firstDraft?.draft) onSelectPost(firstDraft.draft)
    }
  }

  const nowX = nowInfo ? xFor(nowInfo.dayIndex, nowInfo.minuteOfDay) : null

  const popClampedLeft = popData
    ? Math.max(4, Math.min(width - popWidth - 4, popData.x - popWidth / 2))
    : 4
  const stemLeft = popData ? Math.max(12, Math.min(popWidth - 12, popData.x - popClampedLeft)) : 0

  return (
    <div
      ref={stripRef}
      data-tour="week-strip"
      className="gr-strip"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{
        position: 'relative',
        display: 'grid',
        gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
        height: STRIP_H,
        borderRadius: 'var(--gr-r-card)',
        background: 'var(--gr-lift-1)',
        boxShadow: 'inset 0 0 0 1px var(--line)',
        userSelect: 'none',
      }}
    >
      {/* Selected day spotlight */}
      <div
        aria-hidden="true"
        className="gr-strip-spot"
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: 0,
          width: '14.2857%',
          borderRadius: 'var(--gr-r-card)',
          background: 'linear-gradient(180deg, var(--gr-selected) 0%, transparent 100%)',
          boxShadow: 'inset 0 0 0 1px var(--line-2), inset 0 1px 0 var(--gr-hi)',
          transform: `translateX(${selectedDay * 100}%)`,
          transition: 'transform 360ms var(--gr-ease)',
          pointerEvents: 'none',
        }}
      />

      {/* 168-tick cue dial SVG */}
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${width} ${STRIP_H}`}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          overflow: 'visible',
          pointerEvents: 'none',
        }}
      >
        <defs>
          <radialGradient id={focusGradId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--ink)" stopOpacity="0.14" />
            <stop offset="100%" stopColor="var(--ink)" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={stemGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--ink)" stopOpacity="0.95" />
            <stop offset="100%" stopColor="var(--ink)" stopOpacity="0.35" />
          </linearGradient>
        </defs>

        {/* 168 hour ticks */}
        <g>
          {ticks.map((t, i) => (
            <rect
              key={t.index}
              ref={(el) => {
                tickRefs.current[i] = el
              }}
              className="gr-cue-tick"
              x={t.x - 0.5}
              y={base - t.baseH}
              width={1}
              height={t.baseH}
              fill="var(--ink)"
              fillOpacity={t.baseOp}
              style={{ ['--beat' as string]: `${t.beat}ms` }}
            />
          ))}
        </g>

        {/* Moving lamplight ellipse */}
        <ellipse
          ref={lamplightRef}
          cx={0}
          cy={base - 8}
          rx={36}
          ry={22}
          fill={`url(#${focusGradId})`}
          style={{ opacity: 0, pointerEvents: 'none' }}
        />

        {/* Post & slot pins */}
        <g>
          {pins.map((p) => {
            if (p.kind === 'slot') {
              return (
                <line
                  key={p.id}
                  x1={p.x}
                  y1={base}
                  x2={p.x}
                  y2={pinTop + 8}
                  stroke="var(--ink-subtle)"
                  strokeWidth={1}
                  strokeDasharray="2 2.5"
                  strokeOpacity={0.55}
                />
              )
            }

            const strokeColor =
              p.status === 'approved'
                ? 'var(--ok)'
                : p.status === 'review'
                  ? 'var(--ink)'
                  : p.status === 'removed'
                    ? 'var(--stop)'
                    : 'var(--ink-muted)'

            const hollow = p.status === 'draft' || p.status === 'review'

            return (
              <g
                key={p.id}
                className="gr-cue-pin"
                style={{ ['--beat' as string]: `${105 + p.dayIndex * 45 + Math.round(p.minuteOfDay / 30)}ms` }}
              >
                <line
                  x1={p.x}
                  y1={base}
                  x2={p.x}
                  y2={pinTop}
                  stroke={strokeColor}
                  strokeWidth={1.15}
                  strokeOpacity={0.78}
                />
                <circle
                  cx={p.x}
                  cy={pinTop}
                  r={3.25}
                  fill={hollow ? 'var(--ground)' : strokeColor}
                  stroke={strokeColor}
                  strokeWidth={1.35}
                />
              </g>
            )
          })}
        </g>

        {/* Now pin (today on current week only) */}
        {nowX !== null && (
          <g>
            <line
              x1={nowX}
              y1={base + 2}
              x2={nowX}
              y2={pinTop - 5}
              stroke="var(--lamp-wait)"
              strokeWidth={1.25}
              strokeOpacity={0.85}
            />
            <polygon
              points={`${nowX},${pinTop - 9} ${nowX + 4},${pinTop - 5} ${nowX},${pinTop - 1} ${nowX - 4},${pinTop - 5}`}
              fill="var(--lamp-wait)"
            />
          </g>
        )}

        {/* Selected post marker */}
        {selectedPin && (
          <g
            style={{
              transform: `translateX(${selectedPin.x}px)`,
              transition: 'transform 340ms var(--gr-ease)',
            }}
          >
            <line x1={0} y1={base} x2={0} y2={pinTop} stroke={`url(#${stemGradId})`} strokeWidth={1.5} />
            <circle cx={0} cy={pinTop} r={10.5} fill="var(--gr-selected)" />
            <circle cx={0} cy={pinTop} r={7.2} fill="none" stroke="var(--ink)" strokeOpacity={0.38} strokeWidth={1} />
            <circle
              cx={0}
              cy={pinTop}
              r={4}
              fill={selectedPin.status === 'approved' ? 'var(--ok)' : 'var(--ink)'}
            />
          </g>
        )}

        {/* Hover / focus probe ring */}
        {peekPin && (
          <g
            style={{
              transform: `translateX(${peekPin.x}px)`,
              transition: 'transform 180ms var(--gr-ease)',
            }}
          >
            <circle cx={0} cy={pinTop} r={10} fill="none" stroke="var(--ink)" strokeOpacity={0.28} strokeWidth={1} />
            <circle cx={0} cy={pinTop} r={7} fill="none" stroke="var(--ink)" strokeOpacity={0.65} strokeWidth={1.2} />
          </g>
        )}
      </svg>

      {/* 7 clickable day columns */}
      {weekDays.map((day) => {
        const isSelected = selectedDay === day.index
        const hasPosts = (pinsByDay[day.index]?.length ?? 0) > 0
        const isPeeking = peekPin?.dayIndex === day.index
        return (
          <button
            key={day.dateKey || day.index}
            type="button"
            onClick={() => handleColumnClick(day.index)}
            onFocus={() => handleColumnFocus(day.index)}
            onBlur={() => {
              setReadout(null)
              pokeLens(lensRef.current.curX, 0)
            }}
            aria-pressed={isSelected}
            aria-label={`${day.weekdayLong}, ${day.monthName} ${day.dayNum}${day.isToday ? ' (Today)' : ''}`}
            className={`gr-strip-col${isPeeking ? ' is-peek' : ''}`}
            style={{
              position: 'relative',
              zIndex: 1,
              height: STRIP_H,
              padding: '9px 8px 0 11px',
              border: 0,
              borderRadius: 'var(--gr-r-card)',
              background: isPeeking && !isSelected
                ? 'linear-gradient(180deg, var(--gr-lift-2) 0%, transparent 100%)'
                : 'transparent',
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'flex-start',
              gap: 6,
              textAlign: 'left',
              color: 'inherit',
            }}
          >
            <span
              style={{
                fontSize: 'var(--gr-fs-s)',
                fontWeight: 400,
                lineHeight: '20px',
                color: isSelected || day.isToday ? 'var(--ink)' : 'var(--ink-muted)',
              }}
            >
              {day.dayName}
            </span>
            <span
              style={{
                fontSize: 'var(--gr-fs-m)',
                fontWeight: 500,
                lineHeight: '20px',
                fontVariantNumeric: 'tabular-nums',
                color: day.isToday
                  ? 'var(--lamp-wait)'
                  : isSelected || hasPosts
                    ? 'var(--ink)'
                    : 'var(--ink-muted)',
              }}
            >
              {day.dayNum}
            </span>
          </button>
        )
      })}

      {/* Floating cue readout card */}
      {popData && (
        <div
          ref={popRef}
          className="cue-pop"
          data-open={popOpen ? 'true' : 'false'}
          role="status"
          aria-live="polite"
          onClick={() => {
            if (popData.pin.kind === 'draft' && popData.pin.draft) {
              onSelectPost(popData.pin.draft)
            } else if (popData.pin.slot) {
              onOpenSlot(popData.pin.dayIndex, popData.pin.slot)
            }
          }}
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            left: popClampedLeft,
            zIndex: 15,
            minHeight: 54,
            maxWidth: 'min(300px, calc(100% - 8px))',
            borderRadius: 'var(--gr-r-card)',
            background: 'var(--solid)',
            boxShadow:
              'inset 0 0 0 1px var(--line-2), inset 0 1px 0 var(--gr-hi), var(--gr-float-shadow)',
            padding: '8px 11px',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            cursor: 'pointer',
            transformOrigin: `${stemLeft}px top`,
          }}
        >
          {/* 1px stem rising toward the active pin */}
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: -6,
              left: stemLeft,
              width: 1,
              height: 6,
              background: 'var(--line-2)',
              pointerEvents: 'none',
            }}
          />
          {popData.pin.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={popData.pin.imageUrl}
              alt=""
              width={43}
              height={38}
              style={{
                width: 43,
                height: 38,
                borderRadius: 'var(--gr-r-in)',
                objectFit: 'cover',
                flex: '0 0 auto',
                boxShadow: 'inset 0 0 0 1px var(--line)',
              }}
            />
          ) : (
            <span
              aria-hidden="true"
              style={{
                width: 43,
                height: 38,
                borderRadius: 'var(--gr-r-in)',
                background: 'var(--gr-lift-2)',
                boxShadow: 'inset 0 0 0 1px var(--line)',
                display: 'grid',
                placeItems: 'center',
                flex: '0 0 auto',
              }}
            >
              <PlatformIcon service={popData.pin.service} size={15} />
            </span>
          )}
          <div style={{ minWidth: 0, flex: 1 }}>
            <div
              style={{
                fontSize: 'var(--gr-fs-s)',
                color: 'var(--ink-muted)',
                fontVariantNumeric: 'tabular-nums',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {weekDays[popData.pin.dayIndex]?.dayName} {weekDays[popData.pin.dayIndex]?.dayNum} ·{' '}
              {popData.pin.timeLabel} · {platform(popData.pin.service).label}
            </div>
            <div
              style={{
                fontSize: 'var(--gr-fs-m)',
                fontWeight: 500,
                color: 'var(--ink)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {popData.pin.title}
            </div>
          </div>
        </div>
      )}

      <style>{`
        .cue-pop {
          transform-origin: top center;
          opacity: 0;
          transform: scale(0.96);
          pointer-events: none;
          transition:
            opacity 110ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1)),
            transform 110ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1));
        }
        .cue-pop[data-open='true'] {
          opacity: 1;
          transform: scale(1);
          pointer-events: auto;
          transition:
            opacity 150ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1)),
            transform 150ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1));
        }
        .gr-cue-tick {
          transform-box: fill-box;
          transform-origin: bottom center;
          animation: gr-ruler-in 420ms var(--gr-ease) var(--beat, 0ms) both;
        }
        .gr-cue-pin {
          animation: gr-pin-in 380ms var(--gr-ease) var(--beat, 0ms) both;
        }
        @keyframes gr-ruler-in {
          from { transform: scaleY(0.32); opacity: 0.25; }
          to { transform: scaleY(1); opacity: 1; }
        }
        @keyframes gr-pin-in {
          from { transform: translateY(14px); opacity: 0.35; }
          to { transform: translateY(0); opacity: 1; }
        }
        @media (max-width: 600px) {
          .gr-strip-col {
            flex-direction: column;
            align-items: center !important;
            gap: 1px !important;
            padding: 6px 2px 0 !important;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .cue-pop,
          .gr-cue-tick,
          .gr-cue-pin,
          .gr-strip-spot {
            animation: none !important;
            transition: none !important;
          }
        }
      `}</style>
    </div>
  )
}
