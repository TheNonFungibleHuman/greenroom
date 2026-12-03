'use client'

import PlatformIcon from '@/components/PlatformIcon'
import { platform } from '@/lib/platforms'
import { DAY_LABELS, blankWeek, slotsPerWeek, type DayRule, type ScheduleOverride } from '@/lib/schedule'
import type { Channel } from '@/lib/buffer'

/**
 * The posting schedule, editable.
 *
 * One editor, used in onboarding and in settings. The onboarding step used to show
 * the schedule and link out to settings to change it, which dropped a first-time
 * user into the workspace chrome mid-flow — the nav bar appearing out of nowhere.
 * If a screen shows the schedule, it lets you change it.
 */
export default function ScheduleEditor({
  channels,
  overrides,
  onChange,
  compact = false,
}: {
  channels: Channel[]
  overrides: ScheduleOverride
  onChange: (next: ScheduleOverride) => void
  compact?: boolean
}) {
  function rulesFor(c: Channel): DayRule[] {
    return (
      overrides[c.id] ??
      ((c.postingSchedule as DayRule[] | undefined)?.length ? (c.postingSchedule as DayRule[]) : blankWeek())
    )
  }

  function setDay(channelId: string, index: number, patch: Partial<DayRule>) {
    const c = channels.find((x) => x.id === channelId)
    if (!c) return
    const base = rulesFor(c)
    const next = base.map((d, i) => (i === index ? { ...d, ...patch } : d))
    onChange({ ...overrides, [channelId]: next })
  }

  function reset(channelId: string) {
    const all = { ...overrides }
    delete all[channelId]
    onChange(all)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: compact ? 12 : 16, minWidth: 0 }}>
      {channels.map((c) => {
        const rules = rulesFor(c)
        const total = slotsPerWeek(rules)
        const edited = Boolean(overrides[c.id])
        const platLabel = platform(c.service).label
        return (
          <section
            key={c.id}
            className="card"
            style={{
              padding: compact ? '16px' : '20px',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              minWidth: 0,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', minWidth: 0 }}>
              <PlatformIcon service={c.service} size={15} />
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, minWidth: 0 }}>
                <span style={{ fontSize: 'var(--gr-fs-m)', fontWeight: 600, color: 'var(--ink)' }}>
                  {platLabel}
                </span>
                {c.name && c.name.toLowerCase() !== platLabel.toLowerCase() && (
                  <span
                    style={{
                      fontSize: 'var(--gr-fs-s)',
                      color: 'var(--ink-subtle)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {c.name}
                  </span>
                )}
              </div>
              <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="gr-chip" data-tone={total > 0 ? 'ok' : 'wait'}>
                  {total} {total === 1 ? 'slot' : 'slots'} / wk
                </span>
                {edited && (
                  <button
                    type="button"
                    className="btn-ghost gr-sched-reset"
                    onClick={() => reset(c.id)}
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            <div className="gr-sched-grid" data-compact={compact ? 'true' : 'false'}>
              {rules.map((d, i) => (
                <div key={d.day} className="gr-sched-day">
                  <button
                    type="button"
                    className="gr-sched-toggle"
                    onClick={() => setDay(c.id, i, { paused: !d.paused })}
                    aria-pressed={!d.paused}
                    aria-label={`${DAY_LABELS[i]} ${d.paused ? 'paused' : 'active'}`}
                  >
                    <span
                      className={`gr-lamp${!d.paused ? ' gr-lamp-ok' : ''}`}
                      aria-hidden="true"
                      style={{
                        width: 6,
                        height: 6,
                        background: d.paused ? 'transparent' : undefined,
                        boxShadow: d.paused ? 'inset 0 0 0 1px var(--ink-subtle)' : undefined,
                      }}
                    />
                    <span>{DAY_LABELS[i]}</span>
                  </button>

                  {!d.paused ? (
                    <div className="gr-sched-times">
                      {d.times.map((t, ti) => (
                        <div key={ti} className="gr-sched-time-row">
                          <input
                            type="time"
                            className="gr-input gr-sched-time"
                            value={t}
                            aria-label={`${DAY_LABELS[i]} time ${ti + 1}`}
                            onChange={(e) =>
                              setDay(c.id, i, {
                                times: d.times.map((x, xi) => (xi === ti ? e.target.value : x)),
                              })
                            }
                          />
                          <button
                            type="button"
                            className="gr-sched-rm"
                            onClick={() =>
                              setDay(c.id, i, { times: d.times.filter((_, xi) => xi !== ti) })
                            }
                            aria-label={`Remove ${DAY_LABELS[i]} time ${ti + 1}`}
                          >
                            ×
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        className="gr-sched-add"
                        onClick={() => setDay(c.id, i, { times: [...d.times, '12:00'] })}
                        aria-label={`Add a time on ${DAY_LABELS[i]}`}
                      >
                        + Add
                      </button>
                    </div>
                  ) : (
                    <div className="gr-sched-paused">Paused</div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )
      })}

      <style>{`
        .gr-sched-reset {
          min-height: 26px;
          padding: 0 10px;
          font-size: var(--gr-fs-s);
        }
        .gr-sched-grid {
          display: grid;
          grid-template-columns: repeat(7, minmax(0, 1fr));
          gap: 8px;
          min-width: 0;
        }
        .gr-sched-grid[data-compact='true'] {
          gap: 6px;
        }
        .gr-sched-day {
          display: flex;
          flex-direction: column;
          gap: 6px;
          min-width: 0;
        }
        .gr-sched-toggle {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          width: 100%;
          min-height: 30px;
          padding: 0 6px;
          border: 0;
          border-radius: var(--gr-r-ctl);
          background: transparent;
          box-shadow: inset 0 0 0 1px var(--line);
          color: var(--ink-subtle);
          font-size: var(--gr-fs-s);
          font-weight: 600;
          letter-spacing: 0.02em;
          transition:
            background-color 150ms var(--gr-ease),
            color 150ms var(--gr-ease),
            box-shadow 150ms var(--gr-ease);
        }
        .gr-sched-toggle[aria-pressed='true'] {
          background: var(--gr-lift-2);
          color: var(--ink);
          box-shadow:
            inset 0 0 0 1px var(--line-2),
            inset 0 1px 0 var(--gr-hi);
        }
        .gr-sched-toggle:hover {
          color: var(--ink);
          background: var(--gr-lift-1);
        }
        .gr-sched-times {
          display: flex;
          flex-direction: column;
          gap: 5px;
          min-width: 0;
        }
        .gr-sched-time-row {
          display: flex;
          align-items: center;
          gap: 3px;
          min-width: 0;
        }
        .gr-sched-time {
          min-width: 0;
          flex: 1 1 auto;
          padding: 4px 5px;
          font-size: 11.5px;
          line-height: 1.3;
          font-variant-numeric: tabular-nums;
        }
        .gr-sched-rm {
          flex: 0 0 auto;
          display: grid;
          place-items: center;
          width: 22px;
          height: 26px;
          padding: 0;
          border: 0;
          border-radius: var(--gr-r-in);
          background: transparent;
          color: var(--ink-subtle);
          font-size: 14px;
          line-height: 1;
          transition: color 140ms var(--gr-ease), background-color 140ms var(--gr-ease);
        }
        .gr-sched-rm:hover {
          color: var(--stop);
          background: var(--gr-lift-2);
        }
        .gr-sched-add {
          width: 100%;
          min-height: 26px;
          padding: 0 6px;
          border: 1px dashed var(--line-2);
          border-radius: var(--gr-r-ctl);
          background: transparent;
          color: var(--ink-subtle);
          font-size: 11px;
          font-weight: 500;
          transition: color 140ms var(--gr-ease), background-color 140ms var(--gr-ease);
        }
        .gr-sched-add:hover {
          color: var(--ink);
          background: var(--gr-lift-1);
        }
        .gr-sched-paused {
          font-size: 11px;
          color: var(--ink-subtle);
          text-align: center;
          padding: 6px 2px;
        }
        @media (max-width: 820px) {
          .gr-sched-grid {
            grid-template-columns: repeat(4, minmax(0, 1fr));
          }
        }
        @media (max-width: 560px) {
          .gr-sched-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 8px;
          }
        }
      `}</style>
    </div>
  )
}
