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
 * Styled from the app's tokens, so it changes with the theme like every other surface.
 */
export default function SignUp() {
  return (
    <main className="au">
      <style>{`
        .au { background: var(--ground); color: var(--ink); min-height: 100svh; font-family: var(--font-display); -webkit-font-smoothing: antialiased; box-sizing: border-box; }
        .au a { color: inherit; text-decoration: none; }
        .au-wrap { max-width: 900px; margin: 0 auto; padding: 26px 40px 64px; }

        .au-head { display: flex; align-items: center; gap: 11px; padding: 6px 0 0; }
        .au-name { font-size: 17px; font-weight: 700; letter-spacing: -0.03em; }
        .au-head-right { margin-left: auto; display: flex; align-items: center; gap: 14px; font-size: 13px; color: var(--ink-muted); }

        .au-body { padding-top: 74px; max-width: 760px; }
        .au-eyebrow { display: inline-flex; align-items: center; gap: 8px; font-size: 11px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; color: var(--ink-subtle); margin-bottom: 20px; }
        .au-eyebrow::before { content: ''; width: 22px; height: 1px; background: var(--accent); display: block; }
        .au-h1 { font-family: var(--font-prose); font-size: clamp(34px, 4.6vw, 54px); line-height: 1.05; letter-spacing: -0.024em; font-weight: 500; margin: 0 0 16px; max-width: 18ch; }
        .au-sub { font-size: 15.5px; line-height: 1.65; color: var(--ink-muted); margin: 0 0 40px; max-width: 52ch; }

        .au-choices { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
        .au-choice {
          display: block; background: var(--surface); border: 1px solid var(--line); border-radius: 14px; padding: 24px;
          transition: border-color .16s ease, transform .16s ease, box-shadow .16s ease;
        }
        .au-choice:hover { transform: translateY(-2px); border-color: color-mix(in srgb, var(--accent) 55%, var(--line)); box-shadow: 0 18px 40px -22px rgba(0,0,0,.5); }
        .au-choice .n { font-family: var(--font-prose); font-size: 20px; font-weight: 600; letter-spacing: -0.02em; margin-bottom: 8px; }
        .au-choice .d { font-size: 13.5px; line-height: 1.62; color: var(--ink-muted); }
        .au-choice .go { margin-top: 20px; font-size: 13px; font-weight: 700; color: var(--accent); display: flex; align-items: center; gap: 7px; }

        .au-fine { margin-top: 32px; font-size: 12.5px; color: var(--ink-subtle); line-height: 1.7; max-width: 62ch; }
        .au a.ul { color: var(--ink); text-decoration: underline; text-underline-offset: 2px; }

        @media (max-width: 720px) { .au-choices { grid-template-columns: 1fr; } .au-body { padding-top: 44px; } .au-wrap { padding: 22px 22px 48px; } }
        @media (prefers-reduced-motion: reduce) { .au-choice:hover { transform: none; } }
      `}</style>

      <div className="au-wrap">
        <header className="au-head">
          <Logo size={26} />
          <span className="au-name">Greenroom</span>
          <div className="au-head-right">
            <ThemeSwitcher compact />
            <span>
              Already have an account?{' '}
              <a className="ul" href="/signin">
                Sign in
              </a>
            </span>
          </div>
        </header>

        <div className="au-body">
          <div className="au-eyebrow">Sign up</div>
          <h1 className="au-h1">First, who is this account for?</h1>
          <RateLimitNotice action="sign up" />
          <p className="au-sub">
            It changes what Greenroom asks and which content pillars exist. A client account has no
            personal pillar, because a brand is not a person.
          </p>

          <div className="au-choices">
            {/* Forms, not links: this writes to the session, and a GET that writes can be
                fired by a prefetch or a stray URL. */}
            <form method="post" action="/api/begin" style={{ display: 'contents' }}>
              <input type="hidden" name="as" value="personal" />
              <input type="hidden" name="intent" value="signup" />
              <input type="hidden" name="next" value="/api/auth/start" />
              <button
                type="submit"
                className="au-choice"
                style={{ width: '100%', textAlign: 'left', background: 'transparent', color: 'inherit', border: 0, font: 'inherit', cursor: 'pointer' }}
              >
                <div className="n">Just me</div>
                <div className="d">
                  You write and you publish. Greenroom plans the week and you approve it yourself.
                </div>
                <div className="go">
                  Continue to Buffer <span aria-hidden>→</span>
                </div>
              </button>
            </form>

            <form method="post" action="/api/begin" style={{ display: 'contents' }}>
              <input type="hidden" name="as" value="client" />
              <input type="hidden" name="intent" value="signup" />
              <input type="hidden" name="next" value="/api/auth/start" />
              <button
                type="submit"
                className="au-choice"
                style={{ width: '100%', textAlign: 'left', background: 'transparent', color: 'inherit', border: 0, font: 'inherit', cursor: 'pointer' }}
              >
                <div className="n">A client</div>
                <div className="d">
                  Somebody else approves. You send them a link, they comment and sign off without a
                  Buffer account.
                </div>
                <div className="go">
                  Continue to Buffer <span aria-hidden>→</span>
                </div>
              </button>
            </form>
          </div>

          <p className="au-fine">
            Next is Buffer. It handles the password and Greenroom never sees it. If you have connected
            this account before,{' '}
            <a className="ul" href="/signin">
              sign in instead
            </a>{' '}
            and your setup comes back with you. Nothing publishes without a person sending it.
          </p>
        </div>
      </div>
    </main>
  )
}
