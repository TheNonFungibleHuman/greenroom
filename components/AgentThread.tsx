'use client'

/**
 * The agent, as an interface rather than a chat log.
 *
 * A text bubble can say "Working out the slots and writing them now" but it cannot
 * show which step is running, which finished, or which failed — so the owner cannot
 * tell a slow plan from a stuck one. This renders the work: a step list with live
 * state, the summary underneath, and decisions as things you press rather than
 * sentences you reply to.
 */

export type StepState = 'pending' | 'running' | 'done' | 'failed'
export type Step = { label: string; state: StepState }

export type Msg =
  | { kind: 'agent'; id: string; text: string; steps?: Step[]; at?: number }
  | { kind: 'user'; id: string; text: string; at?: number }
  | {
      kind: 'decision'
      id: string
      text: string
      options: Array<{ label: string; action: string }>
      at?: number
    }
  | { kind: 'note'; id: string; text: string; at?: number }

function fmtTime(at?: number) {
  if (!at) return ''
  return new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

export default function AgentThread({
  thread,
  busy,
  onDecide,
}: {
  thread: Msg[]
  busy?: boolean
  onDecide: (action: string, id: string) => void
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {thread.map((m) => {
        if (m.kind === 'note') {
          return (
            <div
              key={m.id}
              className="msg-in"
              style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '2px 0' }}
            >
              <span style={{ flex: 1, height: 1, background: 'var(--line)' }} />
              <span
                style={{
                  fontSize: 'var(--gr-fs-s)',
                  color: 'var(--ink-subtle)',
                  whiteSpace: 'nowrap',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {m.text}
              </span>
              <span style={{ flex: 1, height: 1, background: 'var(--line)' }} />
            </div>
          )
        }

        if (m.kind === 'user') {
          return (
            <div key={m.id} className="msg-in" style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <div
                style={{
                  maxWidth: '88%',
                  background: 'var(--gr-primary-bg)',
                  color: 'var(--gr-primary-ink)',
                  borderRadius: 'var(--gr-r-card) var(--gr-r-card) var(--gr-r-in) var(--gr-r-card)',
                  boxShadow: 'inset 0 1px 0 var(--gr-hi), 0 1px 2px color-mix(in srgb, var(--ink) 14%, transparent)',
                  padding: '9px 13px',
                  fontSize: 'var(--gr-fs-m)',
                  lineHeight: 1.45,
                }}
              >
                {m.text}
              </div>
            </div>
          )
        }

        if (m.kind === 'decision') {
          return (
            <div
              key={m.id}
              className="msg-in card"
              style={{
                padding: '13px 14px',
                borderRadius: 'var(--gr-r-card)',
                background: 'var(--gr-lift-1)',
                boxShadow: 'inset 0 0 0 1px var(--line-2)',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div style={{ fontSize: 'var(--gr-fs-m)', lineHeight: 1.45, color: 'var(--ink)' }}>{m.text}</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {m.options.map((o) => (
                  <button
                    key={o.action}
                    type="button"
                    onClick={() => onDecide(o.action, m.id)}
                    className="btn-ghost"
                    style={{
                      fontSize: 'var(--gr-fs-s)',
                      fontWeight: 500,
                      padding: '6px 12px',
                      borderRadius: 'var(--gr-r-ctl)',
                    }}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>
          )
        }

        // agent
        return (
          <div key={m.id} className="msg-in" style={{ display: 'flex', gap: 10 }}>
            <div
              aria-hidden="true"
              style={{
                width: 24,
                height: 24,
                borderRadius: 'var(--gr-r-ctl)',
                background: 'var(--gr-lift-2)',
                boxShadow: 'inset 0 0 0 1px var(--line)',
                display: 'grid',
                placeItems: 'center',
                flex: '0 0 auto',
                marginTop: 1,
                color: 'var(--ink)',
              }}
            >
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M5 20V11a7 7 0 0 1 14 0v9"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <circle cx="12" cy="3.4" r="2.1" fill="var(--lamp-wait)" />
              </svg>
            </div>

            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <span style={{ fontSize: 'var(--gr-fs-s)', fontWeight: 600, color: 'var(--ink)' }}>
                  Greenroom
                </span>
                {m.at ? (
                  <span
                    style={{
                      fontSize: 'var(--gr-fs-s)',
                      color: 'var(--ink-subtle)',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {fmtTime(m.at)}
                  </span>
                ) : null}
              </div>

              {m.steps && m.steps.length > 0 && (
                <div
                  className="gr-well"
                  style={{
                    borderRadius: 'var(--gr-r-card)',
                    padding: '10px 12px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 7,
                  }}
                >
                  {m.steps.map((s) => (
                    <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <StepMark state={s.state} />
                      <span
                        style={{
                          fontSize: 'var(--gr-fs-s)',
                          lineHeight: 1.4,
                          color:
                            s.state === 'running'
                              ? 'var(--ink)'
                              : s.state === 'failed'
                                ? 'var(--stop)'
                                : s.state === 'done'
                                  ? 'var(--ink-muted)'
                                  : 'var(--ink-subtle)',
                          fontWeight: s.state === 'running' ? 600 : 400,
                        }}
                      >
                        {s.label}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {m.text && (
                <div
                  style={{
                    fontSize: 'var(--gr-fs-m)',
                    lineHeight: 1.48,
                    color: 'var(--ink-muted)',
                    whiteSpace: 'pre-line',
                  }}
                >
                  {m.text}
                </div>
              )}
            </div>
          </div>
        )
      })}

      {busy && (
        <div className="msg-in" style={{ display: 'flex', alignItems: 'center', gap: 8, paddingLeft: 34 }}>
          <span className="gr-lamp gr-lamp-wait" />
          <span style={{ fontSize: 'var(--gr-fs-s)', color: 'var(--ink-subtle)' }}>Working…</span>
        </div>
      )}
    </div>
  )
}

/** A small mark per step state: a tick, a spinner, a cross, or a hollow ring. */
function StepMark({ state }: { state: StepState }) {
  if (state === 'running') {
    return (
      <span
        aria-hidden="true"
        style={{
          width: 12,
          height: 12,
          borderRadius: '50%',
          border: '1.6px solid var(--line-2)',
          borderTopColor: 'var(--lamp-wait)',
          display: 'inline-block',
          animation: 'spin 720ms linear infinite',
          flex: '0 0 auto',
        }}
      />
    )
  }
  if (state === 'done') {
    return (
      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" style={{ flex: '0 0 auto' }}>
        <path
          d="M2.2 6.4 4.7 8.9 9.8 3.4"
          fill="none"
          stroke="var(--ok)"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    )
  }
  if (state === 'failed') {
    return (
      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" style={{ flex: '0 0 auto' }}>
        <path
          d="M3 3l6 6M9 3l-6 6"
          fill="none"
          stroke="var(--stop)"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      </svg>
    )
  }
  return (
    <span
      aria-hidden="true"
      style={{
        width: 12,
        height: 12,
        borderRadius: '50%',
        boxShadow: 'inset 0 0 0 1.5px var(--line-2)',
        display: 'inline-block',
        flex: '0 0 auto',
      }}
    />
  )
}
