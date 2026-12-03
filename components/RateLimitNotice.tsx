import Countdown from './Countdown'
import { readRateLimit } from '@/lib/rate-state'

/**
 * Shown above the sign-in and sign-up doors while Buffer is refusing this app.
 *
 * Without it the person authorises on Buffer's side, comes back, and lands on a broken
 * account read — with no idea that waiting is the fix. The demo is the honest alternative
 * while the door is shut: it uses no Buffer calls at all.
 */
export default async function RateLimitNotice({ action }: { action: 'sign in' | 'sign up' }) {
  const retryAt = await readRateLimit()
  if (!retryAt) return null

  return (
    <div
      role="status"
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 10,
        borderRadius: 'var(--gr-r-card)',
        background: 'color-mix(in srgb, var(--lamp-wait) 10%, var(--surface))',
        boxShadow: 'inset 0 0 0 1px color-mix(in srgb, var(--lamp-wait) 32%, var(--line))',
        padding: '12px 14px',
        color: 'var(--ink)',
      }}
    >
      <span className="lamp lamp-wait" aria-hidden="true" style={{ marginTop: 6 }} />
      <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55 }}>
        <Countdown
          retryAt={retryAt}
          lead={`This app is being rate limited — try to ${action} again in `}
        />{' '}
        In the meantime, you can{' '}
        <form method="post" action="/demo" style={{ display: 'inline' }}>
          <button
            type="submit"
            style={{
              background: 'none',
              border: 0,
              padding: 0,
              font: 'inherit',
              fontWeight: 600,
              color: 'var(--ink)',
              textDecoration: 'underline',
              textUnderlineOffset: 2,
              cursor: 'pointer',
            }}
          >
            check out the demo
          </button>
        </form>{' '}
        to see how Greenroom works.
      </p>
    </div>
  )
}
