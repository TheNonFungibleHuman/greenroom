import type { Metadata } from 'next'
import Logo from '@/components/Logo'

export const metadata: Metadata = { title: 'Sign in · Greenroom' }

/**
 * Sign in does not ask for the account type.
 *
 * We already know it: the Buffer organisation is on file from the first connection, and
 * the callback restores it. Asking again would be asking a returning person to repeat
 * themselves.
 *
 * `?error=already` is the case where somebody tried to sign up with an account that has
 * connected before. That is not a failure, so it reads as a redirection, not an error.
 */
export default async function SignIn({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const { error } = await searchParams
  const already = error === 'already'

  return (
    <main className="auth">
      <style>{`
        .auth {
          --a-bg: #faf7f1; --a-ink: #171310; --a-muted: #6b6157;
          --a-line: rgba(23,19,16,.13); --ink: #171310; --accent: #d9502a; --surface: #fff; --a-accent: #d9502a;
          --a-serif: 'Iowan Old Style','Palatino Linotype',Palatino,Georgia,serif;
          background: var(--a-bg); color: var(--a-ink); min-height: 100svh;
          font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif;
          padding: 26px 34px 60px; box-sizing: border-box;
        }
        .auth a { color: inherit; text-decoration: none; }
        /* Same specificity trap: .auth a would beat .a-go and .a-choice. */
        .auth a.a-go { color: #faf7f1; }
        .auth a.a-choice { color: var(--a-ink); }
        .a-head { display: flex; align-items: center; gap: 11px; max-width: 900px; margin: 0 auto; }
        .a-head .t { font-size: 17px; font-weight: 600; letter-spacing: -.02em; }
        .a-head .s { margin-left: auto; font-size: 13px; color: var(--a-muted); }
        .a-body { max-width: 620px; margin: 0 auto; padding-top: 84px; }
        .a-eyebrow { font-size: 11px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; color: var(--a-accent); margin-bottom: 18px; }
        .a-h1 { font-family: var(--a-serif); font-size: clamp(32px, 4.2vw, 48px); line-height: 1.06; letter-spacing: -.024em; font-weight: 400; margin: 0 0 14px; }
        .a-sub { font-size: 16px; line-height: 1.6; color: var(--a-muted); margin: 0 0 34px; }
        .a-notice {
          background: #fff; border: 1px solid var(--a-line); border-left: 3px solid var(--a-accent);
          border-radius: 10px; padding: 15px 17px; font-size: 14px; line-height: 1.6; margin-bottom: 26px;
        }
        .a-go {
          display: inline-flex; align-items: center; gap: 9px; background: var(--a-ink); color: #faf7f1;
          border-radius: 100px; padding: 14px 26px; font-size: 14.5px; font-weight: 600;
          transition: transform .16s ease, background .16s ease;
        }
        .a-go:hover { transform: translateY(-1px); background: #2a2119; }
        .a-alt { margin-top: 22px; font-size: 13.5px; color: var(--a-muted); }
        .a-alt a { color: var(--a-ink); text-decoration: underline; text-underline-offset: 2px; }
        @media (prefers-reduced-motion: reduce) { .a-go:hover { transform: none; } }
      `}</style>

      <header className="a-head">
        <Logo size={26} />
        <span className="t">Greenroom</span>
        <span className="s">
          New here? <a href="/signup" style={{ color: 'var(--a-ink)', textDecoration: 'underline', textUnderlineOffset: 2 }}>Sign up</a>
        </span>
      </header>

      <div className="a-body">
        <div className="a-eyebrow">Sign in</div>
        <h1 className="a-h1">Welcome back.</h1>
        <p className="a-sub">
          Connect the Buffer account you used before and Greenroom picks up where it left off, with
          the account type you chose the first time.
        </p>

        {already && (
          <div className="a-notice">
            This Buffer account has connected before, so it already has a Greenroom setup. Sign in
            and it comes back, rather than starting over.
          </div>
        )}

        <a className="a-go" href="/api/begin?intent=signin&next=/api/auth/start">
          Connect Buffer
        </a>

        <p className="a-alt">
          Buffer handles the password. Greenroom only receives the access it needs to read the
          account and create drafts.
        </p>
      </div>
    </main>
  )
}
