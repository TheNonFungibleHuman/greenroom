import type { Metadata } from 'next'
import Logo from '@/components/Logo'
import RateLimitNotice from '@/components/RateLimitNotice'
import ThemeSwitcher from '@/components/ThemeSwitcher'

export const metadata: Metadata = { title: 'Sign up · Greenroom' }
export const dynamic = 'force-dynamic'

/**
 * Sign up asks its one question before connecting, not after.
 *
 * The account type decides what the rest of setup asks and which pillars exist, so it
 * has to be known before the Buffer round trip. Asking afterwards meant connecting an
 * account and then answering a question that could have sent you down a different path.
 *
 * Styled from the Gestalt token system, so it changes with the theme like every other surface.
 */
export default function SignUp() {
  return (
    <main className="gr-auth-shell">
      <style>{`
        .gr-auth-shell {
          min-height: 100svh;
          display: flex;
          flex-direction: column;
          gap: clamp(18px, 3vw, 28px);
          padding: clamp(14px, 3.4vw, 30px) clamp(14px, 4vw, 40px);
        }
        .gr-auth-head {
          display: flex;
          align-items: center;
          gap: 12px;
          row-gap: 10px;
          flex-wrap: wrap;
          min-width: 0;
        }
        .gr-auth-head-right {
          margin-left: auto;
          display: flex;
          align-items: center;
          gap: 14px;
          flex-wrap: wrap;
          font-size: 13px;
          color: var(--ink-muted);
        }
        .gr-auth-link {
          color: var(--ink);
          font-weight: 500;
          text-decoration: underline;
          text-underline-offset: 2px;
        }
        .gr-auth-center {
          flex: 1;
          display: grid;
          place-items: center;
          padding: clamp(8px, 3vw, 24px) 0;
          min-width: 0;
        }
        .gr-auth-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          font-size: 11.5px;
          font-weight: 600;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: var(--ink-subtle);
        }
        .gr-auth-choices {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }
        .gr-auth-choice {
          width: 100%;
          display: flex;
          flex-direction: column;
          gap: 8px;
          padding: 18px 20px;
          border: 0;
          border-radius: var(--gr-r-card);
          background: var(--gr-lift-2);
          box-shadow: inset 0 0 0 1px var(--line);
          color: var(--ink);
          text-align: left;
          font: inherit;
          cursor: pointer;
          transition:
            background-color 150ms var(--gr-ease),
            box-shadow 150ms var(--gr-ease),
            transform 150ms var(--gr-ease);
        }
        .gr-auth-choice:hover,
        .gr-auth-choice:focus-visible {
          background: var(--gr-lift-3);
          box-shadow: inset 0 0 0 1px var(--line-2);
          transform: translateY(-1px);
        }
        .gr-auth-choice:active {
          transform: translateY(0);
        }
        .gr-auth-choice-dot {
          width: 8px;
          height: 8px;
          border-radius: var(--gr-r-pill);
          background: var(--ink-subtle);
          flex: 0 0 auto;
          transition:
            background-color 150ms var(--gr-ease),
            box-shadow 150ms var(--gr-ease);
        }
        .gr-auth-choice:hover .gr-auth-choice-dot,
        .gr-auth-choice:focus-visible .gr-auth-choice-dot {
          background: var(--lamp-wait);
          box-shadow: 0 0 0 3px color-mix(in srgb, var(--lamp-wait) 22%, transparent);
        }
        @media (max-width: 600px) {
          .gr-auth-choices {
            grid-template-columns: 1fr;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .gr-auth-choice:hover,
          .gr-auth-choice:focus-visible {
            transform: none;
          }
        }
      `}</style>

      <header className="gr-auth-head">
        <a href="/" style={{ display: 'inline-flex', alignItems: 'center' }}>
          <Logo withWordmark size={24} wordmarkSize={18} />
        </a>
        <div className="gr-auth-head-right">
          <ThemeSwitcher compact />
          <span>
            Already have an account?{' '}
            <a className="gr-auth-link" href="/signin">
              Sign in
            </a>
          </span>
        </div>
      </header>

      <div className="gr-auth-center">
        <section
          className="gr-panel"
          style={{
            width: 'min(100%, 640px)',
            minWidth: 0,
            padding: 'clamp(22px, 4vw, 34px)',
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="gr-auth-eyebrow">
              <span
                aria-hidden="true"
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 'var(--gr-r-pill)',
                  background: 'var(--accent)',
                  display: 'inline-block',
                }}
              />
              Sign up
            </div>
            <h1
              style={{
                fontSize: 'clamp(26px, 4vw, 34px)',
                fontWeight: 600,
                letterSpacing: '-0.025em',
                lineHeight: 1.12,
              }}
            >
              First, who is this account for?
            </h1>
          </div>

          <RateLimitNotice action="sign up" />

          <p style={{ fontSize: 14.5, lineHeight: 1.6, color: 'var(--ink-muted)' }}>
            It changes what Greenroom asks and which content pillars exist. A client account has no
            personal pillar, because a brand is not a person.
          </p>

          <div className="gr-auth-choices">
            {/* Forms, not links: this writes to the session, and a GET that writes can be
                fired by a prefetch or a stray URL. */}
            <form method="post" action="/api/begin" style={{ display: 'contents' }}>
              <input type="hidden" name="as" value="personal" />
              <input type="hidden" name="intent" value="signup" />
              <input type="hidden" name="next" value="/api/auth/start" />
              <button type="submit" className="gr-auth-choice">
                <span
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 9,
                    fontSize: 16,
                    fontWeight: 600,
                    letterSpacing: '-0.015em',
                  }}
                >
                  <span className="gr-auth-choice-dot" aria-hidden="true" />
                  Just me
                </span>
                <span style={{ fontSize: 13.5, lineHeight: 1.55, color: 'var(--ink-muted)' }}>
                  You write and you publish. Greenroom plans the week and you approve it yourself.
                </span>
                <span
                  style={{
                    marginTop: 6,
                    fontSize: 13,
                    fontWeight: 600,
                    color: 'var(--gr-accent-text)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  Continue to Buffer <span aria-hidden="true">→</span>
                </span>
              </button>
            </form>

            <form method="post" action="/api/begin" style={{ display: 'contents' }}>
              <input type="hidden" name="as" value="client" />
              <input type="hidden" name="intent" value="signup" />
              <input type="hidden" name="next" value="/api/auth/start" />
              <button type="submit" className="gr-auth-choice">
                <span
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 9,
                    fontSize: 16,
                    fontWeight: 600,
                    letterSpacing: '-0.015em',
                  }}
                >
                  <span className="gr-auth-choice-dot" aria-hidden="true" />
                  A client
                </span>
                <span style={{ fontSize: 13.5, lineHeight: 1.55, color: 'var(--ink-muted)' }}>
                  Somebody else approves. You send them a link, they comment and sign off without a
                  Buffer account.
                </span>
                <span
                  style={{
                    marginTop: 6,
                    fontSize: 13,
                    fontWeight: 600,
                    color: 'var(--gr-accent-text)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  Continue to Buffer <span aria-hidden="true">→</span>
                </span>
              </button>
            </form>
          </div>

          <p style={{ fontSize: 12.5, lineHeight: 1.6, color: 'var(--ink-subtle)' }}>
            Next is Buffer. It handles the password and Greenroom never sees it. If you have
            connected this account before,{' '}
            <a className="gr-auth-link" href="/signin">
              sign in instead
            </a>{' '}
            and your setup comes back with you. Nothing publishes without a person sending it.
          </p>
        </section>
      </div>
    </main>
  )
}
