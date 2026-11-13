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
              <span style={{ fontSize: 11, color: 'var(--ink-subtle)', whiteSpace: 'nowrap' }}>{m.text}</span>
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
                  background: 'var(--accent)',
                  color: 'var(--accent-ink)',
                  borderRadius: '14px 14px 4px 14px',
                  padding: '10px 14px',
                  fontSize: 13.5,
                  lineHeight: 1.5,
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
              style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 11 }}
            >
              <div style={{ fontSize: 13.5, lineHeight: 1.55, color: 'var(--ink)' }}>{m.text}</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                {m.options.map((o) => (
                  <button
                    key={o.action}
                    onClick={() => onDecide(o.action, m.id)}
                    className="btn-ghost"
                    style={{ fontSize: 12.5, fontWeight: 600, padding: '7px 14px' }}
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
              aria-hidden
              style={{
                width: 22,
                height: 22,
                borderRadius: 7,
                background: 'var(--surface-2)',
                display: 'grid',
                placeItems: 'center',
                flex: '0 0 auto',
                marginTop: 1,
              }}
            >
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path
                  d="M5 20V11a7 7 0 0 1 14 0v9"
                  stroke="var(--accent)"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
                <circle cx="12" cy="3.4" r="2.1" fill="var(--accent)" />
              </svg>
            </div>

            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--ink)' }}>Greenroom</span>
                <span style={{ fontSize: 10.5, color: 'var(--ink-subtle)' }}>{fmtTime(m.at)}</span>
              </div>

              {m.steps && m.steps.length > 0 && (
                <div
                  style={{
                    border: '1px solid var(--line)',
                    borderRadius: 10,
                    padding: '9px 11px',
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
                          fontSize: 12,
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
                <div style={{ fontSize: 13.5, lineHeight: 1.55, color: 'var(--ink-muted)' }}>{m.text}</div>
              )}
            </div>
          </div>
        )
      })}

      {busy && (
        <div className="msg-in" style={{ display: 'flex', alignItems: 'center', gap: 8, paddingLeft: 32 }}>
          <span className="dot" />
          <span style={{ fontSize: 12, color: 'var(--ink-subtle)' }}>Working…</span>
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
        aria-hidden
        style={{
          width: 12,
          height: 12,
          borderRadius: '50%',
          border: '1.6px solid var(--line)',
          borderTopColor: 'var(--accent)',
          display: 'inline-block',
          animation: 'spin 720ms linear infinite',
          flex: '0 0 auto',
        }}
      />
    )
  }
  if (state === 'done') {
    return (
      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden style={{ flex: '0 0 auto' }}>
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
      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden style={{ flex: '0 0 auto' }}>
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
      aria-hidden
      style={{
        width: 12,
        height: 12,
        borderRadius: '50%',
        border: '1.6px solid var(--line)',
        display: 'inline-block',
        flex: '0 0 auto',
      }}
    />
  )
}
