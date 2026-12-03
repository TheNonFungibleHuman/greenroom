'use client'

import { useState } from 'react'
import { clearBrand } from '@/lib/client-store'

/**
 * Changing what this account is.
 *
 * The choice used to exist only on the screen shown *before* connecting — which is also
 * the screen that used to overwrite the account's real setting. Now that a returning
 * account keeps what it already is, changing it has to be possible somewhere, and
 * somewhere is here: a deliberate click, posted, on the account it belongs to.
 *
 * It is a POST form on purpose (T192). As a link, any navigation to the URL re-filed
 * the workspace — and it stuck for every future sign-in.
 */
export default function AccountTypeSwitch({ accountType }: { accountType: 'personal' | 'client' }) {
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0 }}>
      <div>
        <div style={{ fontSize: 'var(--gr-fs-m)', fontWeight: 600, color: 'var(--ink)' }}>
          What this account is
        </div>
        <div
          style={{
            fontSize: 'var(--gr-fs-s)',
            color: 'var(--ink-subtle)',
            marginTop: 3,
            lineHeight: 1.5,
          }}
        >
          This is remembered for the account, so connecting again keeps it.
        </div>
      </div>

      <div className="gr-acct-grid">
        {options.map((o) => {
          const active = o.key === accountType
          const pending = busy === o.key
          return (
            <form
              key={o.key}
              method="post"
              action="/api/begin"
              style={{ display: 'contents' }}
              onSubmit={() => {
                clearBrand()
                setBusy(o.key)
              }}
            >
              <input type="hidden" name="as" value={o.key} />
              <input type="hidden" name="next" value="/profile" />
              <button
                type="submit"
                aria-current={active ? 'true' : undefined}
                disabled={active || busy !== null}
                className="gr-acct-choice"
                data-active={active ? 'true' : 'false'}
              >
                <span
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 'var(--gr-fs-m)',
                    fontWeight: 600,
                    width: '100%',
                  }}
                >
                  <span
                    className={`gr-lamp${active ? ' gr-lamp-ok' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{o.label}</span>
                  {active && (
                    <span className="gr-chip" data-tone="ok" style={{ marginLeft: 'auto' }}>
                      Current
                    </span>
                  )}
                  {pending && (
                    <span className="gr-chip" data-tone="wait" style={{ marginLeft: 'auto' }}>
                      Switching…
                    </span>
                  )}
                </span>
                <span
                  style={{
                    fontSize: 'var(--gr-fs-s)',
                    color: 'var(--ink-muted)',
                    lineHeight: 1.45,
                  }}
                >
                  {o.blurb}
                </span>
              </button>
            </form>
          )
        })}
      </div>

      <style>{`
        .gr-acct-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
          gap: 10px;
          min-width: 0;
        }
        .gr-acct-choice {
          display: flex;
          flex-direction: column;
          gap: 6px;
          width: 100%;
          min-width: 0;
          padding: 14px 16px;
          border: 0;
          border-radius: var(--gr-r-card);
          background: var(--surface);
          box-shadow: inset 0 0 0 1px var(--line);
          color: var(--ink);
          text-align: left;
          cursor: pointer;
          transition:
            background-color 150ms var(--gr-ease),
            box-shadow 150ms var(--gr-ease);
        }
        .gr-acct-choice:hover:not(:disabled) {
          background: var(--gr-lift-2);
          box-shadow: inset 0 0 0 1px var(--line-2);
        }
        .gr-acct-choice[data-active='true'] {
          background: var(--gr-selected);
          box-shadow:
            inset 0 0 0 1px var(--gr-done),
            inset 0 1px 0 var(--gr-hi);
          cursor: default;
        }
        .gr-acct-choice:disabled:not([data-active='true']) {
          opacity: 0.6;
          cursor: wait;
        }
      `}</style>
    </div>
  )
}
