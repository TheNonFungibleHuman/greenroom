import '@/app/preweek.css'
import type { Metadata } from 'next'
import Logo from '@/components/Logo'
import RateLimitNotice from '@/components/RateLimitNotice'

export const metadata: Metadata = { title: 'Sign up · Greenroom' }
export const dynamic = 'force-dynamic'

/**
 * Sign up asks its one question before connecting, not after.
 *
 * The account type decides what the rest of setup asks and which pillars exist, so it
 * has to be known before the Buffer round trip. Asking afterwards meant connecting an
 * account and then answering a question that could have sent you down a different path.
 */
export default function SignUp() {
  return (
    <main className="gr-preweek gr-pw-shell">
      <header className="gr-pw-head">
        <a href="/" style={{ display: 'inline-flex', alignItems: 'center' }}>
          <Logo withWordmark size={26} wordmarkSize={19} />
        </a>
        <div className="gr-pw-head-right">
          <span>
            Already have an account?{' '}
            <a className="gr-pw-link" href="/signin">
              Sign in
            </a>
          </span>
        </div>
      </header>

      <div className="gr-pw-center">
        <section
          className="gr-panel"
          style={{
            width: 'min(100%, 640px)',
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
            First, who is this account for?
          </h1>

          <RateLimitNotice action="sign up" />

          <p style={{ fontSize: 15, lineHeight: 1.6, color: '#555555' }}>
            It changes what Greenroom asks and which content pillars exist. A client account has no
            personal pillar, because a brand is not a person.
          </p>

          <div className="gr-pw-choices">
            {/* Forms, not links: this writes to the session, and a GET that writes can be
                fired by a prefetch or a stray URL. */}
            <form method="post" action="/api/begin" style={{ display: 'contents' }}>
              <input type="hidden" name="as" value="personal" />
              <input type="hidden" name="intent" value="signup" />
              <input type="hidden" name="next" value="/api/auth/start" />
              <button type="submit" className="gr-pw-choice">
                <span
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 9,
                    fontSize: 16.5,
                    fontWeight: 600,
                    letterSpacing: '-0.015em',
                  }}
                >
                  <span className="gr-pw-choice-dot" aria-hidden="true" />
                  Just me
                </span>
                <span style={{ fontSize: 14, lineHeight: 1.55, color: '#595959' }}>
                  You write and you publish. Greenroom plans the week and you approve it yourself.
                </span>
                <span className="gr-pw-choice-cta">
                  Continue to Buffer <span aria-hidden="true">→</span>
                </span>
              </button>
            </form>

            <form method="post" action="/api/begin" style={{ display: 'contents' }}>
              <input type="hidden" name="as" value="client" />
              <input type="hidden" name="intent" value="signup" />
              <input type="hidden" name="next" value="/api/auth/start" />
              <button type="submit" className="gr-pw-choice" data-warm="true">
                <span
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 9,
                    fontSize: 16.5,
                    fontWeight: 600,
                    letterSpacing: '-0.015em',
                  }}
                >
                  <span className="gr-pw-choice-dot" aria-hidden="true" />
                  A client
                </span>
                <span style={{ fontSize: 14, lineHeight: 1.55, color: '#595959' }}>
                  Somebody else approves. You send them a link, they comment and sign off without a
                  Buffer account.
                </span>
                <span className="gr-pw-choice-cta">
                  Continue to Buffer <span aria-hidden="true">→</span>
                </span>
              </button>
            </form>
          </div>

          <p style={{ fontSize: 13, lineHeight: 1.6, color: '#555555' }}>
            Next is Buffer. It handles the password and Greenroom never sees it. If you have
            connected this account before,{' '}
            <a className="gr-pw-link" href="/signin">
              sign in instead
            </a>{' '}
            and your setup comes back with you. Nothing publishes without a person sending it.
          </p>
        </section>
      </div>
    </main>
  )
}
