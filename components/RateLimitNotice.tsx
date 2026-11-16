import Link from 'next/link'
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
        border: '1px solid var(--line)',
        background: 'var(--surface)',
        borderRadius: 10,
        padding: '12px 14px',
        marginBottom: 20,
        maxWidth: 460,
      }}
    >
      <p style={{ margin: 0, fontSize: 13, lineHeight: 1.55 }}>
        <Countdown
          retryAt={retryAt}
          lead={`This app is being rate limited — try to ${action} again in `}
        />{' '}
        In the meantime, you can{' '}
        <Link href="/demo" style={{ fontWeight: 600, color: 'var(--ink)' }}>
          check out the demo
        </Link>{' '}
        to see how Greenroom works.
      </p>
    </div>
  )
}
