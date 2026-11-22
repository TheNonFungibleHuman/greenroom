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
 * Styled from the app's tokens, so it changes with the theme like every other surface.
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
    <main className="au">
      <style>{`
        .au { background: var(--ground); color: var(--ink); min-height: 100svh; font-family: var(--font-display); -webkit-font-smoothing: antialiased; box-sizing: border-box; }
        .au a { color: inherit; text-decoration: none; }
        .au-wrap { max-width: 900px; margin: 0 auto; padding: 26px 40px 64px; }

        .au-head { display: flex; align-items: center; gap: 11px; padding: 6px 0 0; }
        .au-name { font-size: 17px; font-weight: 700; letter-spacing: -0.03em; }
        .au-head-right { margin-left: auto; display: flex; align-items: center; gap: 14px; font-size: 13px; color: var(--ink-muted); }

        .au-body { padding-top: 84px; max-width: 620px; }
        .au-eyebrow { display: inline-flex; align-items: center; gap: 8px; font-size: 11px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; color: var(--ink-subtle); margin-bottom: 20px; }
        .au-eyebrow::before { content: ''; width: 22px; height: 1px; background: var(--accent); display: block; }
        .au-h1 { font-family: var(--font-prose); font-size: clamp(34px, 4.4vw, 52px); line-height: 1.05; letter-spacing: -0.024em; font-weight: 500; margin: 0 0 16px; }
        .au-sub { font-size: 15.5px; line-height: 1.65; color: var(--ink-muted); margin: 0 0 34px; max-width: 48ch; }

        .au-notice { background: var(--surface); border: 1px solid var(--line); border-left: 3px solid var(--accent); border-radius: 10px; padding: 16px 18px; font-size: 14px; line-height: 1.62; margin-bottom: 26px; color: var(--ink); }

        .au a.go {
          display: inline-flex; align-items: center; gap: 9px; background: var(--accent); color: var(--accent-ink);
          border-radius: 100px; padding: 14px 27px; font-size: 14.5px; font-weight: 600;
          transition: transform .16s ease, filter .16s ease;
        }
        .au a.go:hover { transform: translateY(-1px); filter: brightness(1.06); }
        .au-alt { margin-top: 22px; font-size: 13px; color: var(--ink-subtle); line-height: 1.7; max-width: 52ch; }
        .au a.ul { color: var(--ink); text-decoration: underline; text-underline-offset: 2px; }

        @media (max-width: 720px) { .au-body { padding-top: 48px; } .au-wrap { padding: 22px 22px 48px; } }
        @media (prefers-reduced-motion: reduce) { .au a.go:hover { transform: none; } }
      `}</style>

      <div className="au-wrap">
        <header className="au-head">
          <Logo size={26} />
          <span className="au-name">Greenroom</span>
          <div className="au-head-right">
            <ThemeSwitcher compact />
            <span>
              New here?{' '}
              <a className="ul" href="/signup">
                Sign up
              </a>
            </span>
          </div>
        </header>

        <div className="au-body">
          <div className="au-eyebrow">Sign in</div>
          <h1 className="au-h1">Welcome back.</h1>
          <RateLimitNotice action="sign in" />
          <p className="au-sub">
            Connect the Buffer account you used before. Greenroom picks up where it left off, with
            the account type you chose the first time, and opens on this week.
          </p>

          {already && (
            <div className="au-notice">
              This Buffer account has connected before, so it already has a Greenroom setup. Sign in
              and it comes back, rather than starting over.
            </div>
          )}

          {/* A form, not a link: it writes to the session. */}
          <form method="post" action="/api/begin">
            <input type="hidden" name="intent" value="signin" />
            <input type="hidden" name="next" value="/api/auth/start" />
            <button
              type="submit"
              className="go"
              style={{ background: 'transparent', border: 0, font: 'inherit', cursor: 'pointer', padding: 0 }}
            >
              Connect Buffer <span aria-hidden>→</span>
            </button>
          </form>

          <p className="au-alt">
            Buffer handles the password. Greenroom only receives the access it needs to read the
            account and create drafts.
          </p>
        </div>
      </div>
    </main>
  )
}
