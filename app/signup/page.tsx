import type { Metadata } from 'next'
import Logo from '@/components/Logo'

export const metadata: Metadata = { title: 'Sign up · Greenroom' }

/**
 * Sign up asks its one question before connecting, not after.
 *
 * The account type decides what the rest of the setup asks and which pillars exist, so
 * it has to be known before the Buffer round trip. Asking afterwards meant a person
 * connected an account and then had to answer a question that could have sent them
 * down a different path entirely.
 */
export default function SignUp() {
  return (
    <main className="auth">
      <style>{`
        .auth {
          --a-bg: #faf7f1; --a-ink: #171310; --a-muted: #6b6157;
          --a-line: rgba(23,19,16,.13); --ink: #171310; --accent: #d9502a; --surface: #fff; --a-accent: #d9502a; --a-card: #fff;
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
        .a-body { max-width: 760px; margin: 0 auto; padding-top: 72px; }
        .a-eyebrow { font-size: 11px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; color: var(--a-accent); margin-bottom: 18px; }
        .a-h1 { font-family: var(--a-serif); font-size: clamp(32px, 4.4vw, 50px); line-height: 1.06; letter-spacing: -.024em; font-weight: 400; margin: 0 0 14px; }
        .a-sub { font-size: 16px; line-height: 1.6; color: var(--a-muted); margin: 0 0 40px; max-width: 52ch; }
        .a-choices { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
        .a-choice {
          display: block; background: var(--a-card); border: 1px solid var(--a-line);
          border-radius: 14px; padding: 24px; transition: border-color .16s ease, transform .16s ease, box-shadow .16s ease;
        }
        .a-choice:hover { border-color: rgba(23,19,16,.32); transform: translateY(-2px); box-shadow: 0 14px 34px -20px rgba(23,19,16,.4); }
        .a-choice .n { font-size: 16px; font-weight: 650; letter-spacing: -.01em; margin-bottom: 8px; }
        .a-choice .d { font-size: 13.5px; line-height: 1.6; color: var(--a-muted); }
        .a-choice .go { margin-top: 18px; font-size: 13px; font-weight: 650; color: var(--a-accent); }
        .a-fine { margin-top: 30px; font-size: 12.5px; color: var(--a-muted); line-height: 1.65; }
        .a-fine a { color: var(--a-ink); text-decoration: underline; text-underline-offset: 2px; }
        @media (max-width: 680px) { .a-choices { grid-template-columns: 1fr; } .a-body { padding-top: 44px; } }
        @media (prefers-reduced-motion: reduce) { .a-choice:hover { transform: none; } }
      `}</style>

      <header className="a-head">
        <Logo size={26} />
        <span className="t">Greenroom</span>
        <span className="s">
          Already have an account? <a href="/signin" style={{ color: 'var(--a-ink)', textDecoration: 'underline', textUnderlineOffset: 2 }}>Sign in</a>
        </span>
      </header>

      <div className="a-body">
        <div className="a-eyebrow">Sign up</div>
        <h1 className="a-h1">First, who is this account for?</h1>
        <p className="a-sub">
          It changes what Greenroom asks and which content pillars exist. A client account has no
          personal pillar, because a brand is not a person.
        </p>

        <div className="a-choices">
          <a className="a-choice" href="/api/begin?as=personal&intent=signup&next=/api/auth/start">
            <div className="n">Just me</div>
            <div className="d">
              You write and you publish. Greenroom plans the week and you approve it yourself.
            </div>
            <div className="go">Continue to Buffer</div>
          </a>

          <a className="a-choice" href="/api/begin?as=client&intent=signup&next=/api/auth/start">
            <div className="n">A client</div>
            <div className="d">
              Somebody else approves. You send them a link, they comment and sign off without a
              Buffer account.
            </div>
            <div className="go">Continue to Buffer</div>
          </a>
        </div>

        <p className="a-fine">
          Next is Buffer. It handles the password and Greenroom never sees it. If you have connected
          this account before, <a href="/signin">sign in instead</a>. Nothing publishes without a
          person sending it.
        </p>
      </div>
    </main>
  )
}
