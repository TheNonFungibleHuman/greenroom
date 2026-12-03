'use client'

import { useMemo, type JSX } from 'react'
import PlatformIcon from '@/components/PlatformIcon'

export type CalendarTone = 'live' | 'approved' | 'waiting' | 'draft' | 'missed'

export type CalendarItem = {
  id: string
  dayKey: string // 'YYYY-MM-DD'
  timeLabel: string // e.g. '10:00'
  service: string
  channelName: string
  title: string
  tone: CalendarTone
  statusLabel: string
}

export type MonthCalendarGridProps = {
  year: number
  month: number // 0-based (0..11)
  todayKey: string // 'YYYY-MM-DD'
  items: CalendarItem[]
  selectedItemId?: string | null
  selectedDayKey?: string | null
  onSelectItem: (item: CalendarItem) => void
  onSelectDay?: (dayKey: string, date: Date) => void
  onAddForDay?: (dayKey: string, date: Date) => void
  direction?: -1 | 0 | 1
  cadenceSummary?: {
    total: number
    badges: Array<{ label: string; tone: CalendarTone }>
  }
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const
const MAX_VISIBLE_ROWS = 3

function toDayKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

type CellInfo = {
  dayKey: string
  date: Date
  dayNumber: number
  inMonth: boolean
  isToday: boolean
  isPast: boolean
  weekdayIndex: number
}

export default function MonthCalendarGrid(props: MonthCalendarGridProps): JSX.Element {
  const {
    year,
    month,
    todayKey,
    items,
    selectedItemId = null,
    selectedDayKey = null,
    onSelectItem,
    onSelectDay,
    onAddForDay,
    direction = 0,
    cadenceSummary,
  } = props

  const itemsByDay = useMemo(() => {
    const map = new Map<string, CalendarItem[]>()
    for (const item of items) {
      const bucket = map.get(item.dayKey)
      if (bucket) bucket.push(item)
      else map.set(item.dayKey, [item])
    }
    return map
  }, [items])

  const cells = useMemo<CellInfo[]>(() => {
    const first = new Date(year, month, 1)
    const startOffset = (first.getDay() + 6) % 7
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7
    const out: CellInfo[] = []
    for (let i = 0; i < totalCells; i++) {
      const date = new Date(year, month, 1 - startOffset + i)
      const dayKey = toDayKey(date)
      out.push({
        dayKey,
        date,
        dayNumber: date.getDate(),
        inMonth: date.getMonth() === month && date.getFullYear() === year,
        isToday: dayKey === todayKey,
        isPast: dayKey < todayKey,
        weekdayIndex: i % 7,
      })
    }
    return out
  }, [year, month, todayKey])

  // 7 weekday micro-density ticks for the optional cadence strip, echoing /week's cue dial.
  const weekdayTicks = useMemo(() => {
    const counts = [0, 0, 0, 0, 0, 0, 0]
    for (const cell of cells) {
      if (!cell.inMonth) continue
      const list = itemsByDay.get(cell.dayKey)
      if (list) counts[cell.weekdayIndex] += list.length
    }
    const max = Math.max(1, ...counts)
    return counts.map((count, idx) => ({
      idx,
      label: WEEKDAYS[idx],
      count,
      height: count === 0 ? 4 : Math.round(5 + (count / max) * 11),
      opacity: count === 0 ? 0.18 : 0.35 + (count / max) * 0.55,
    }))
  }, [cells, itemsByDay])

  const totalRows = Math.max(1, Math.ceil(cells.length / 7))

  return (
    <section className="gr-cal-panel" aria-label="Monthly schedule">
      {cadenceSummary && (
        <div className="gr-cal-cadence">
          <div className="gr-cal-cadence-left">
            <svg
              className="gr-cal-dial"
              width="38"
              height="18"
              viewBox="0 0 38 18"
              aria-hidden="true"
            >
              {weekdayTicks.map((t) => (
                <rect
                  key={t.label}
                  x={1 + t.idx * 5.2}
                  y={17 - t.height}
                  width="2.4"
                  height={t.height}
                  rx="1"
                  fill="var(--ink)"
                  fillOpacity={t.opacity}
                />
              ))}
            </svg>
            <span className="gr-cal-cadence-total">
              {cadenceSummary.total} {cadenceSummary.total === 1 ? 'post' : 'posts'}
            </span>
          </div>
          {cadenceSummary.badges.length > 0 && (
            <div className="gr-cal-cadence-badges">
              {cadenceSummary.badges.map((b, idx) => (
                <span key={`${b.tone}-${idx}`} className="gr-cal-cadence-badge" data-tone={b.tone}>
                  <span className="gr-cal-dot" data-tone={b.tone} aria-hidden="true" />
                  <span>{b.label}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="gr-cal-head-row" role="row">
        {WEEKDAYS.map((day) => (
          <div key={day} className="gr-cal-head-cell" role="columnheader">
            {day}
          </div>
        ))}
      </div>

      <div
        key={`${year}-${month}`}
        className="gr-cal-grid gr-cal-month-anim"
        role="grid"
        style={{ ['--cal-dir' as string]: direction }}
      >
        {cells.map((cell, idx) => {
          const dayItems = itemsByDay.get(cell.dayKey) ?? []
          const visibleItems = dayItems.slice(0, MAX_VISIBLE_ROWS)
          const overflowCount = Math.max(0, dayItems.length - MAX_VISIBLE_ROWS)
          const isSelectedDay = selectedDayKey === cell.dayKey
          const isLastCol = (idx + 1) % 7 === 0
          const isLastRow = Math.floor(idx / 7) === totalRows - 1

          const dayLabel = cell.date.toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
          })

          return (
            <div
              key={cell.dayKey}
              role="gridcell"
              aria-selected={isSelectedDay || undefined}
              data-in-month={cell.inMonth ? 'true' : 'false'}
              data-today={cell.isToday ? 'true' : 'false'}
              data-selected={isSelectedDay ? 'true' : 'false'}
              data-past={cell.isPast ? 'true' : 'false'}
              data-last-col={isLastCol ? 'true' : 'false'}
              data-last-row={isLastRow ? 'true' : 'false'}
              className="gr-cal-cell"
              onClick={(e) => {
                if (e.target === e.currentTarget) {
                  onSelectDay?.(cell.dayKey, cell.date)
                }
              }}
            >
              <div className="gr-cal-cell-top">
                {onSelectDay ? (
                  <button
                    type="button"
                    className="gr-cal-day-btn"
                    onClick={() => onSelectDay(cell.dayKey, cell.date)}
                    aria-label={`${dayLabel}${cell.isToday ? ', today' : ''}${dayItems.length ? `, ${dayItems.length} scheduled` : ''}`}
                  >
                    <span className="gr-cal-day-num">{cell.dayNumber}</span>
                    {cell.isToday && <span className="gr-cal-today-lamp" aria-hidden="true" />}
                  </button>
                ) : (
                  <span className="gr-cal-day-static">
                    <span className="gr-cal-day-num">{cell.dayNumber}</span>
                    {cell.isToday && <span className="gr-cal-today-lamp" aria-hidden="true" />}
                  </span>
                )}

                {onAddForDay && (
                  <button
                    type="button"
                    className="gr-cal-add"
                    onClick={() => onAddForDay(cell.dayKey, cell.date)}
                    aria-label={`New post on ${dayLabel}`}
                    title="New post"
                  >
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      aria-hidden="true"
                    >
                      <path d="M8 3v10M3 8h10" />
                    </svg>
                  </button>
                )}
              </div>

              {dayItems.length > 0 && (
                <>
                  <div className="gr-cal-posts-desktop">
                    {visibleItems.map((item) => {
                      const isSelectedItem = selectedItemId === item.id
                      return (
                        <button
                          key={item.id}
                          type="button"
                          className="gr-cal-post"
                          data-selected={isSelectedItem ? 'true' : 'false'}
                          data-tone={item.tone}
                          aria-pressed={isSelectedItem}
                          title={`${item.timeLabel} · ${item.channelName} · ${item.statusLabel}\n${item.title}`}
                          onClick={() => onSelectItem(item)}
                        >
                          <span className="gr-cal-dot" data-tone={item.tone} aria-hidden="true" />
                          <PlatformIcon service={item.service} size={12} />
                          <span className="gr-cal-post-title">{item.title}</span>
                          {item.timeLabel && (
                            <span className="gr-cal-post-time">{item.timeLabel}</span>
                          )}
                        </button>
                      )
                    })}
                    {overflowCount > 0 && (
                      <button
                        type="button"
                        className="gr-cal-more"
                        onClick={() => {
                          if (onSelectDay) onSelectDay(cell.dayKey, cell.date)
                          else if (dayItems[MAX_VISIBLE_ROWS]) onSelectItem(dayItems[MAX_VISIBLE_ROWS])
                        }}
                      >
                        +{overflowCount} more
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    className="gr-cal-posts-mobile"
                    aria-label={`${dayItems.length} ${dayItems.length === 1 ? 'post' : 'posts'} on ${dayLabel}`}
                    onClick={() => {
                      if (onSelectDay) onSelectDay(cell.dayKey, cell.date)
                      else onSelectItem(dayItems[0])
                    }}
                  >
                    <span className="gr-cal-mobile-dots">
                      {dayItems.slice(0, 4).map((item) => (
                        <span
                          key={item.id}
                          className="gr-cal-dot"
                          data-tone={item.tone}
                          aria-hidden="true"
                        />
                      ))}
                    </span>
                    <span className="gr-cal-mobile-count">{dayItems.length}</span>
                  </button>
                </>
              )}
            </div>
          )
        })}
      </div>

      <style>{`
        .gr-cal-panel {
          width: 100%;
          min-width: 0;
          max-width: 100%;
          border-radius: var(--gr-r-card);
          background: var(--surface);
          box-shadow: inset 0 0 0 1px var(--line);
          overflow: hidden;
        }

        .gr-cal-cadence {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px 14px;
          flex-wrap: wrap;
          padding: 9px 12px;
          background: var(--gr-lift-1);
          border-bottom: 1px solid var(--line);
        }
        .gr-cal-cadence-left {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          min-width: 0;
        }
        .gr-cal-dial {
          flex: 0 0 auto;
          display: block;
        }
        .gr-cal-cadence-total {
          font-size: var(--gr-fs-s);
          font-weight: 600;
          color: var(--ink);
          font-variant-numeric: tabular-nums;
        }
        .gr-cal-cadence-badges {
          display: inline-flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 6px 12px;
        }
        .gr-cal-cadence-badge {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 11.5px;
          font-weight: 500;
          color: var(--ink-muted);
          font-variant-numeric: tabular-nums;
          white-space: nowrap;
        }

        .gr-cal-head-row {
          display: grid;
          grid-template-columns: repeat(7, minmax(0, 1fr));
          border-bottom: 1px solid var(--line);
          background: var(--gr-lift-1);
        }
        .gr-cal-head-cell {
          padding: 8px 9px;
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          color: var(--ink-subtle);
          line-height: 1;
        }
        .gr-cal-head-cell:not(:last-child) {
          border-right: 1px solid var(--line);
        }

        .gr-cal-grid {
          display: grid;
          grid-template-columns: repeat(7, minmax(0, 1fr));
        }

        .gr-cal-month-anim {
          opacity: 1;
          transform: translateX(0);
          filter: blur(0);
          transition:
            opacity 180ms var(--ease-emil-out),
            transform 180ms var(--ease-emil-out),
            filter 180ms var(--ease-emil-out);
        }
        @starting-style {
          .gr-cal-month-anim {
            opacity: 0;
            transform: translateX(calc(var(--cal-dir, 0) * 10px));
            filter: blur(1.5px);
          }
        }

        .gr-cal-cell {
          position: relative;
          min-width: 0;
          min-height: 108px;
          padding: 7px 6px 6px;
          display: flex;
          flex-direction: column;
          gap: 4px;
          border-right: 1px solid var(--line);
          border-bottom: 1px solid var(--line);
          background: transparent;
          transition: background-color 140ms var(--ease-emil-out);
        }
        .gr-cal-cell[data-last-col='true'] {
          border-right: 0;
        }
        .gr-cal-cell[data-last-row='true'] {
          border-bottom: 0;
        }
        .gr-cal-cell[data-in-month='false'] {
          background: color-mix(in srgb, var(--ground) 38%, var(--surface));
        }
        .gr-cal-cell[data-in-month='false'] .gr-cal-day-num {
          color: var(--ink-subtle);
          opacity: 0.72;
        }
        .gr-cal-cell[data-in-month='false'] .gr-cal-posts-desktop,
        .gr-cal-cell[data-in-month='false'] .gr-cal-posts-mobile {
          opacity: 0.68;
        }
        .gr-cal-cell[data-selected='true'] {
          background: var(--gr-selected);
          box-shadow: inset 0 0 0 1px var(--line-2);
        }
        .gr-cal-cell[data-today='true'] {
          box-shadow: inset 0 2px 0 var(--lamp-wait);
        }
        .gr-cal-cell[data-today='true'][data-selected='true'] {
          box-shadow:
            inset 0 2px 0 var(--lamp-wait),
            inset 0 0 0 1px var(--line-2);
        }

        .gr-cal-cell-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 4px;
          min-height: 22px;
        }

        .gr-cal-day-btn,
        .gr-cal-day-static {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          border: 0;
          background: transparent;
          padding: 2px 4px;
          margin: -2px -2px;
          border-radius: var(--gr-r-in);
          color: var(--ink);
          line-height: 1;
          transition: background-color 140ms var(--ease-emil-out);
        }
        @media (hover: hover) and (pointer: fine) {
          .gr-cal-day-btn:hover {
            background: var(--gr-lift-2);
          }
        }
        .gr-cal-day-btn:active {
          transform: scale(0.97);
        }

        .gr-cal-day-num {
          font-size: var(--gr-fs-s);
          font-weight: 500;
          font-variant-numeric: tabular-nums;
          color: var(--ink-muted);
        }
        .gr-cal-cell[data-today='true'] .gr-cal-day-num {
          color: var(--gr-now-ink);
          font-weight: 700;
        }
        .gr-cal-cell[data-selected='true'] .gr-cal-day-num {
          color: var(--ink);
          font-weight: 600;
        }

        .gr-cal-today-lamp {
          width: 7px;
          height: 7px;
          border-radius: 999px;
          background: var(--lamp-wait);
          flex: 0 0 auto;
          box-shadow: 0 0 7px 1px color-mix(in srgb, var(--lamp-wait) 65%, transparent);
        }

        .gr-cal-add {
          width: 22px;
          height: 22px;
          padding: 0;
          border: 0;
          border-radius: var(--gr-r-in);
          display: grid;
          place-items: center;
          background: var(--gr-lift-2);
          color: var(--ink-muted);
          box-shadow: inset 0 0 0 1px var(--line);
          opacity: 0;
          pointer-events: none;
          transform: scale(0.95);
          transition:
            opacity 140ms var(--ease-emil-out),
            transform 140ms var(--ease-emil-out),
            background-color 140ms var(--ease-emil-out),
            color 140ms var(--ease-emil-out);
        }
        @media (hover: hover) and (pointer: fine) {
          .gr-cal-cell:hover .gr-cal-add {
            opacity: 1;
            pointer-events: auto;
            transform: scale(1);
          }
          .gr-cal-add:hover {
            background: var(--gr-lift-3);
            color: var(--ink);
          }
        }
        .gr-cal-add:focus-visible {
          opacity: 1;
          pointer-events: auto;
          transform: scale(1);
        }
        .gr-cal-add:active {
          transform: scale(0.94);
        }

        .gr-cal-posts-desktop {
          display: flex;
          flex-direction: column;
          gap: 2px;
          min-width: 0;
        }

        .gr-cal-post {
          width: 100%;
          min-width: 0;
          display: flex;
          align-items: center;
          gap: 5px;
          padding: 3.5px 5px;
          border: 0;
          border-radius: var(--gr-r-in);
          background: transparent;
          color: var(--ink);
          text-align: left;
          transition:
            transform 140ms var(--ease-emil-out),
            background-color 140ms var(--ease-emil-out),
            box-shadow 140ms var(--ease-emil-out);
        }
        @media (hover: hover) and (pointer: fine) {
          .gr-cal-post:hover {
            background: var(--gr-lift-2);
          }
        }
        .gr-cal-post:active {
          transform: scale(0.97);
        }
        .gr-cal-post[data-selected='true'] {
          background: var(--gr-lift-3);
          box-shadow: inset 0 0 0 1px var(--line-2);
        }

        .gr-cal-dot {
          width: 6px;
          height: 6px;
          border-radius: 999px;
          flex: 0 0 auto;
          background: var(--ink-subtle);
        }
        .gr-cal-dot[data-tone='live'],
        .gr-cal-dot[data-tone='approved'] {
          background: var(--ok);
        }
        .gr-cal-dot[data-tone='waiting'] {
          background: var(--lamp-wait);
          box-shadow: 0 0 5px color-mix(in srgb, var(--lamp-wait) 55%, transparent);
        }
        .gr-cal-dot[data-tone='draft'] {
          width: 7px;
          height: 7px;
          background: transparent;
          border: 1px dashed var(--ink-muted);
        }
        .gr-cal-dot[data-tone='missed'] {
          background: var(--stop);
        }

        .gr-cal-post-title {
          flex: 1 1 auto;
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          font-size: 11.5px;
          font-weight: 500;
          line-height: 1.25;
          color: var(--ink);
        }
        .gr-cal-post-time {
          flex: 0 0 auto;
          font-size: 10.5px;
          font-variant-numeric: tabular-nums;
          color: var(--ink-subtle);
          line-height: 1;
        }

        .gr-cal-more {
          align-self: flex-start;
          border: 0;
          background: transparent;
          padding: 2px 5px;
          border-radius: var(--gr-r-in);
          font-size: 11px;
          font-weight: 600;
          font-variant-numeric: tabular-nums;
          color: var(--ink-muted);
          transition:
            transform 140ms var(--ease-emil-out),
            background-color 140ms var(--ease-emil-out),
            color 140ms var(--ease-emil-out);
        }
        @media (hover: hover) and (pointer: fine) {
          .gr-cal-more:hover {
            background: var(--gr-lift-2);
            color: var(--ink);
          }
        }
        .gr-cal-more:active {
          transform: scale(0.97);
        }

        .gr-cal-posts-mobile {
          display: none;
        }

        @media (max-width: 960px) {
          .gr-cal-post-time {
            display: none;
          }
        }

        @media (max-width: 720px) {
          .gr-cal-cadence {
            padding: 8px 10px;
          }
          .gr-cal-head-cell {
            padding: 7px 2px;
            text-align: center;
            font-size: 10px;
          }
          .gr-cal-cell {
            min-height: 54px;
            padding: 5px 4px;
            gap: 4px;
          }
          .gr-cal-cell-top {
            min-height: 18px;
          }
          .gr-cal-add {
            display: none;
          }
          .gr-cal-posts-desktop {
            display: none;
          }
          .gr-cal-posts-mobile {
            display: inline-flex;
            align-items: center;
            justify-content: space-between;
            gap: 4px;
            width: 100%;
            min-width: 0;
            padding: 3px 4px;
            border: 0;
            border-radius: var(--gr-r-in);
            background: var(--gr-lift-1);
            color: var(--ink-muted);
            transition: transform 140ms var(--ease-emil-out), background-color 140ms var(--ease-emil-out);
          }
          .gr-cal-posts-mobile:active {
            transform: scale(0.97);
          }
          .gr-cal-mobile-dots {
            display: inline-flex;
            align-items: center;
            gap: 3px;
            flex-wrap: wrap;
            min-width: 0;
          }
          .gr-cal-mobile-count {
            font-size: 10px;
            font-weight: 600;
            font-variant-numeric: tabular-nums;
            color: var(--ink);
            flex: 0 0 auto;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .gr-cal-month-anim {
            transition: opacity 150ms ease !important;
          }
          @starting-style {
            .gr-cal-month-anim {
              opacity: 0;
              transform: none;
              filter: none;
            }
          }
        }
      `}</style>
    </section>
  )
}
