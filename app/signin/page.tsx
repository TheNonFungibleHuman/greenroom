import type { Metadata } from 'next'
import Logo from '@/components/Logo'
import RateLimitNotice from '@/components/RateLimitNotice'
import ThemeSwitcher from '@/components/ThemeSwitcher'

export const metadata: Metadata = { title: 'Sign in · Greenroom' }
export const dynamic = 'force-dynamic'

/**
 * Sign in does not ask for the account type.
 *
 * The Buffer organisation is on file from the first connection and the callback restores
 * it, so asking again would ask a returning person to repeat themselves. It also goes
 * straight to the calendar rather than back through the read-through.
 *
 * Styled from the Gestalt token system, so it changes with the theme like every other surface.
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
      `}</style>

      <header className="gr-auth-head">
        <a href="/" style={{ display: 'inline-flex', alignItems: 'center' }}>
          <Logo withWordmark size={24} wordmarkSize={18} />
        </a>
        <div className="gr-auth-head-right">
          <ThemeSwitcher compact />
          <span>
            New here?{' '}
            <a className="gr-auth-link" href="/signup">
              Sign up
            </a>
          </span>
        </div>
      </header>

      <div className="gr-auth-center">
        <section
          className="gr-panel"
          style={{
            width: 'min(100%, 540px)',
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
              Sign in
            </div>
            <h1
              style={{
                fontSize: 'clamp(26px, 4vw, 34px)',
                fontWeight: 600,
                letterSpacing: '-0.025em',
                lineHeight: 1.12,
              }}
            >
              Welcome back.
            </h1>
          </div>

          <RateLimitNotice action="sign in" />

          <p style={{ fontSize: 14.5, lineHeight: 1.6, color: 'var(--ink-muted)' }}>
            Connect the Buffer account you used before. Greenroom picks up where it left off, with
            the account type you chose the first time, and opens on this week.
          </p>

          {already && (
            <div
              role="status"
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 10,
                background: 'var(--gr-lift-2)',
                borderRadius: 'var(--gr-r-card)',
                boxShadow: 'inset 0 0 0 1px var(--line-2)',
                padding: '12px 14px',
                fontSize: 13.5,
                lineHeight: 1.55,
                color: 'var(--ink)',
              }}
            >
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

          <p style={{ fontSize: 12.5, lineHeight: 1.6, color: 'var(--ink-subtle)' }}>
            Buffer handles the password. Greenroom only receives the access it needs to read the
            account and create drafts.
          </p>
        </section>
      </div>
    </main>
  )
}
