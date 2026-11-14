/**
 * The hero's product window.
 *
 * Not a screenshot. It is drawn from the same tokens as the workspace, so it takes the
 * ground and the accent of whichever theme is selected, and it stays sharp at any size.
 * The content is a real week: days, platforms, queue lamps, pillar pills and times.
 */
export default function HeroWindow() {
  const rows: Array<[string, string, string, string, string, 'wait' | 'ok']> = [
    ['Mon 9', 'threads', 'One night per hour in the air. That is our rule for long-haul.', 'Educational', '09:00', 'ok'],
    ['Tue 10', 'x', 'A family moved their Rome week from August to late October.', 'Product', '14:30', 'wait'],
    ['Wed 11', 'x', 'An unbooked day is the one thing worth paying for.', 'Opinion', '14:30', 'wait'],
    ['Thu 12', 'instagram', 'Seven nights in Japan is not worth the flight. Eleven is.', 'Opinion', '10:00', 'wait'],
  ]

  return (
    <div
      style={{
        background: 'var(--surface)',
        border: '1px solid var(--line)',
        borderRadius: 16,
        overflow: 'hidden',
        boxShadow: '0 1px 2px rgba(0,0,0,.06), 0 34px 70px -28px rgba(0,0,0,.45)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 7,
          padding: '12px 15px',
          borderBottom: '1px solid var(--line)',
          background: 'var(--surface-2)',
        }}
      >
        <span style={{ width: 9, height: 9, borderRadius: '50%', background: 'var(--line)' }} />
        <span style={{ width: 9, height: 9, borderRadius: '50%', background: 'var(--line)' }} />
        <span style={{ width: 9, height: 9, borderRadius: '50%', background: 'var(--line)' }} />
        <span style={{ marginLeft: 10, fontSize: 11, color: 'var(--ink-subtle)' }}>Greenroom</span>
        <span style={{ marginLeft: 'auto', fontSize: 10.5, color: 'var(--ink-subtle)' }}>6 planned · 3 cleared</span>
      </div>

      <div style={{ padding: '18px 18px 16px' }}>
        <div
          style={{
            fontFamily: 'var(--font-prose)',
            fontSize: 21,
            fontWeight: 600,
            letterSpacing: '-0.03em',
            lineHeight: 1.1,
          }}
        >
          Week of 9 November
        </div>
        <div style={{ fontSize: 11.5, color: 'var(--ink-subtle)', marginTop: 4 }}>
          Meridian Travel · 4 channels
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 16 }}>
          {rows.map(([day, service, text, pillar, time, lamp]) => (
            <div
              key={day}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                background: 'var(--ground)',
                borderRadius: 10,
                padding: '9px 11px',
              }}
            >
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: lamp === 'ok' ? 'var(--ok)' : 'var(--lamp-wait)',
                  flex: '0 0 auto',
                }}
              />
              <span
                aria-hidden
                style={{
                  width: 12,
                  height: 12,
                  flex: '0 0 auto',
                  background: 'currentColor',
                  opacity: 0.75,
                  maskImage: `url(/icons/${service}.svg)`,
                  WebkitMaskImage: `url(/icons/${service}.svg)`,
                  maskSize: 'contain',
                  WebkitMaskSize: 'contain',
                  maskRepeat: 'no-repeat',
                  WebkitMaskRepeat: 'no-repeat',
                  maskPosition: 'center',
                  WebkitMaskPosition: 'center',
                }}
              />
              <span
                style={{
                  flex: 1,
                  minWidth: 0,
                  fontSize: 12.5,
                  overflow: 'hidden',
                  whiteSpace: 'nowrap',
                  textOverflow: 'ellipsis',
                  fontFamily: 'var(--font-prose)',
                }}
              >
                {text}
              </span>
              <span
                style={{
                  fontSize: 10,
                  color: 'var(--ink-muted)',
                  background: 'var(--surface-2)',
                  borderRadius: 100,
                  padding: '2px 7px',
                  flex: '0 0 auto',
                }}
              >
                {pillar}
              </span>
              <span style={{ fontSize: 10.5, color: 'var(--ink-subtle)', flex: '0 0 auto' }}>{time}</span>
            </div>
          ))}
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            marginTop: 14,
            paddingTop: 12,
            borderTop: '1px solid var(--line)',
            fontSize: 11,
            color: 'var(--ink-subtle)',
          }}
        >
          <span style={{ color: 'var(--ink-muted)' }}>Sat, Sun are empty</span>
          <span
            style={{
              marginLeft: 'auto',
              background: 'var(--accent)',
              color: 'var(--accent-ink)',
              borderRadius: 100,
              padding: '4px 11px',
              fontSize: 10.5,
              fontWeight: 700,
            }}
          >
            Plan with AI
          </span>
        </div>
      </div>
    </div>
  )
}
