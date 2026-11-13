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
    <div style={{ display: 'flex', flexDirection: 'column', gap: compact ? 10 : 14 }}>
      {channels.map((c) => {
        const rules = rulesFor(c)
        const total = slotsPerWeek(rules)
        const edited = Boolean(overrides[c.id])
        return (
          <section
            key={c.id}
            className="card"
            style={{ padding: compact ? '14px 16px' : '18px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <PlatformIcon service={c.service} size={15} />
              <span style={{ fontSize: 13, fontWeight: 600 }}>{platform(c.service).label}</span>
              <span style={{ marginLeft: 'auto', fontSize: 11.5, color: 'var(--ink-subtle)' }}>
                {total} {total === 1 ? 'slot' : 'slots'} a week
              </span>
              {edited && (
                <button
                  onClick={() => reset(c.id)}
                  style={{ background: 'none', border: 0, color: 'var(--ink-subtle)', fontSize: 11, fontWeight: 600 }}
                >
                  Reset
                </button>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0,1fr))', gap: compact ? 6 : 8 }}>
              {rules.map((d, i) => (
                <div key={d.day} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <button
                    onClick={() => setDay(c.id, i, { paused: !d.paused })}
                    aria-pressed={!d.paused}
                    aria-label={`${DAY_LABELS[i]} ${d.paused ? 'paused' : 'active'}`}
                    style={{
                      fontSize: 10.5,
                      fontWeight: 700,
                      letterSpacing: '.05em',
                      textTransform: 'uppercase',
                      padding: '5px 0',
                      borderRadius: 7,
                      border: '1px solid ' + (d.paused ? 'var(--line)' : 'transparent'),
                      background: d.paused ? 'transparent' : 'var(--surface-2)',
                      color: d.paused ? 'var(--ink-subtle)' : 'var(--ink)',
                    }}
                  >
                    {DAY_LABELS[i]}
                  </button>

                  {!d.paused &&
                    d.times.map((t, ti) => (
                      <div key={ti} style={{ display: 'flex', gap: 2 }}>
                        <input
                          type="time"
                          value={t}
                          aria-label={`${DAY_LABELS[i]} time ${ti + 1}`}
                          onChange={(e) =>
                            setDay(c.id, i, {
                              times: d.times.map((x, xi) => (xi === ti ? e.target.value : x)),
                            })
                          }
                          style={{
                            width: '100%',
                            minWidth: 0,
                            background: 'var(--surface-2)',
                            border: '1px solid var(--line)',
                            borderRadius: 6,
                            padding: '4px 5px',
                            fontSize: 10.5,
                            color: 'var(--ink)',
                            colorScheme: 'dark',
                            outline: 'none',
                          }}
                        />
                        <button
                          onClick={() => setDay(c.id, i, { times: d.times.filter((_, xi) => xi !== ti) })}
                          aria-label={`Remove ${DAY_LABELS[i]} time ${ti + 1}`}
                          style={{ background: 'none', border: 0, color: 'var(--ink-subtle)', fontSize: 12, padding: '0 1px' }}
                        >
                          ×
                        </button>
                      </div>
                    ))}

                  {!d.paused && (
                    <button
                      onClick={() => setDay(c.id, i, { times: [...d.times, '12:00'] })}
                      aria-label={`Add a time on ${DAY_LABELS[i]}`}
                      style={{
                        fontSize: 10,
                        fontWeight: 600,
                        color: 'var(--ink-subtle)',
                        background: 'none',
                        border: '1px dashed var(--line)',
                        borderRadius: 6,
                        padding: '2px 0',
                      }}
                    >
                      +
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}
