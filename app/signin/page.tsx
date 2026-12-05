import '@/app/preweek.css'
import type { Metadata } from 'next'
import Logo from '@/components/Logo'
import RateLimitNotice from '@/components/RateLimitNotice'

export const metadata: Metadata = { title: 'Sign in · Greenroom' }
export const dynamic = 'force-dynamic'

/**
 * Sign in does not ask for the account type.
 *
 * The Buffer organisation is on file from the first connection and the callback restores
 * it, so asking again would ask a returning person to repeat themselves. It also goes
 * straight to the calendar rather than back through the read-through.
 *
 * `?error=already` is somebody who tried to sign up with an account that has connected
 * before. That is not a failure, so it reads as a redirection, not an error.
 */
export default async function SignIn({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const { error } = await searchParams
  const already = error === 'already'

  return (
    <main className="gr-preweek gr-pw-shell">
      <header className="gr-pw-head">
        <a href="/" style={{ display: 'inline-flex', alignItems: 'center' }}>
          <Logo withWordmark size={26} wordmarkSize={19} />
        </a>
        <div className="gr-pw-head-right">
          <span>
            New here?{' '}
            <a className="gr-pw-link" href="/signup">
              Sign up
            </a>
          </span>
        </div>
      </header>

      <div className="gr-pw-center">
        <section
          className="gr-panel"
          style={{
            width: 'min(100%, 540px)',
            minWidth: 0,
            padding: 'clamp(24px, 4vw, 38px)',
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
          }}
        >
          <h1
            style={{
              fontSize: 'clamp(28px, 4vw, 36px)',
              fontWeight: 600,
              letterSpacing: '-0.03em',
              lineHeight: 1.1,
              color: '#080808',
            }}
          >
            Welcome back.
          </h1>

          <RateLimitNotice action="sign in" />

          <p style={{ fontSize: 15, lineHeight: 1.6, color: '#555555' }}>
            Connect the Buffer account you used before. Greenroom picks up where it left off, with
            the account type you chose the first time, and opens on this week.
          </p>

          {already && (
            <div role="status" className="gr-pw-notice">
              <span className="lamp lamp-wait" aria-hidden="true" style={{ marginTop: 6 }} />
              <span>
                This Buffer account has connected before, so it already has a Greenroom setup. Sign
                in and it comes back, rather than starting over.
              </span>
            </div>
          )}

          {/* A form, not a link: it writes to the session. */}
          <form method="post" action="/api/begin">
            <input type="hidden" name="intent" value="signin" />
            <input type="hidden" name="next" value="/api/auth/start" />
            <button type="submit" className="btn">
              Connect Buffer <span aria-hidden="true">→</span>
            </button>
          </form>

          <p style={{ fontSize: 13, lineHeight: 1.6, color: '#555555' }}>
            Buffer handles the password. Greenroom only receives the access it needs to read the
            account and create drafts.
          </p>
        </section>
      </div>
    </main>
  )
}
