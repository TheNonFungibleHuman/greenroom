'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

/**
 * Changing what this account is.
 *
 * The choice used to exist only on the screen shown *before* connecting — which is also
 * the screen that used to overwrite the account's real setting. Now that a returning
 * account keeps what it already is, changing it has to be possible somewhere, and
 * somewhere is here: a deliberate click, posted, on the account it belongs to.
 *
 * It is a POST on purpose. As a link, any navigation to the URL re-filed the workspace —
 * and it stuck for every future sign-in.
 */
export default function AccountTypeSwitch({ accountType }: { accountType: 'personal' | 'client' }) {
  const router = useRouter()
  const [busy, setBusy] = useState<'personal' | 'client' | null>(null)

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

  async function choose(key: 'personal' | 'client') {
    if (key === accountType || busy) return
    setBusy(key)
    try {
      await fetch(`/api/begin?as=${key}`, { method: 'POST' })
      router.refresh()
    } finally {
      setBusy(null)
    }
  }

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
            <button
              key={o.key}
              type="button"
              onClick={() => choose(o.key)}
              aria-current={active ? 'true' : undefined}
              disabled={active || busy !== null}
              className="card"
              style={{
                padding: '13px 15px',
                border: `1px solid ${active ? 'var(--accent)' : 'var(--line)'}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
                textAlign: 'left',
                background: 'transparent',
                color: 'inherit',
                cursor: active ? 'default' : 'pointer',
                opacity: busy === o.key ? 0.6 : 1,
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
            </button>
          )
        })}
      </div>
    </div>
  )
}
