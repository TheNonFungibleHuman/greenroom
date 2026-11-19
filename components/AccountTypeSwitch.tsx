'use client'

import Link from 'next/link'

/**
 * Changing what this account is.
 *
 * The choice used to exist only on the screen shown *before* connecting — which is also
 * the screen that used to overwrite the account's real setting. Now that a returning
 * account keeps what it already is, changing it has to be possible somewhere, and
 * somewhere is here: an explicit act, on the account it belongs to.
 */
export default function AccountTypeSwitch({ accountType }: { accountType: 'personal' | 'client' }) {
  const options = [
    {
      key: 'personal' as const,
      label: 'Just me',
      blurb: 'You approve the week and it goes into your Buffer queue.',
    },
    {
      key: 'client' as const,
      label: 'Client work',
      blurb: 'You send a link, they approve, and it schedules itself.',
    },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div>
        <div style={{ fontSize: 13.5, fontWeight: 600 }}>What this account is</div>
        <div style={{ fontSize: 12, color: 'var(--ink-subtle)', marginTop: 2, lineHeight: 1.5 }}>
          This is remembered for the account, so connecting again keeps it.
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        {options.map((o) => {
          const active = o.key === accountType
          return (
            <Link
              key={o.key}
              href={`/api/begin?as=${o.key}&next=/profile`}
              aria-current={active ? 'true' : undefined}
              className="card"
              style={{
                padding: '13px 15px',
                border: `1px solid ${active ? 'var(--accent)' : 'var(--line)'}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
                textDecoration: 'none',
                color: 'inherit',
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, fontWeight: 600 }}>
                <span className={active ? 'lamp lamp-ok' : 'lamp lamp-idle'} />
                {o.label}
                {active && (
                  <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--accent)', letterSpacing: '.06em' }}>
                    CURRENT
                  </span>
                )}
              </span>
              <span style={{ fontSize: 12, color: 'var(--ink-muted)', lineHeight: 1.45 }}>{o.blurb}</span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
