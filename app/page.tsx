import Logo from '@/components/Logo'
import ThemeSwitcher from '@/components/ThemeSwitcher'
import ScrollDemo from '@/components/landing/ScrollDemo'
import HeroWindow from '@/components/landing/HeroWindow'

/**
 * The landing page.
 *
 * It uses the app's own themes rather than a separate marketing palette, so the page
 * that introduces the product is made of the same four grounds, the same typefaces
 * and the same accent the product uses. Pick "navy" in the corner and the whole page
 * follows, exactly as it would inside the workspace.
 */
export default function Landing() {
  return (
    <main className="lp">
      <style>{`
        .lp {
          background: var(--ground);
          color: var(--ink);
          min-height: 100svh;
          font-family: var(--font-display);
          -webkit-font-smoothing: antialiased;
        }
        .lp a { color: inherit; text-decoration: none; }
        /* .lp a is class+element, so it outranks a single-class button rule and every
           button inherited the body ink. On a green accent that is dark on dark. These
           selectors are deliberately more specific than .lp a. */
        .lp a.lp-btn-primary { color: var(--accent-ink); }
        .lp a.lp-btn-ghost { color: var(--ink); }
        .lp-wrap { max-width: 1180px; margin: 0 auto; padding: 0 40px; }

        .lp-nav { display: flex; align-items: center; gap: 12px; padding: 26px 0; }
        .lp-nav-name { font-size: 17px; font-weight: 700; letter-spacing: -0.03em; }
        .lp-nav-right { margin-left: auto; display: flex; align-items: center; gap: 10px; }

        .lp-btn {
          display: inline-flex; align-items: center; gap: 8px;
          padding: 12px 22px; border-radius: 100px; font-size: 14px; font-weight: 600;
          border: 1px solid transparent; cursor: pointer;
          transition: transform .16s ease, background .16s ease, border-color .16s ease;
          font-family: inherit;
        }
        .lp-btn:hover { transform: translateY(-1px); }
        .lp-btn-primary { background: var(--accent); color: var(--accent-ink); }
        .lp-btn-ghost { border-color: var(--line); color: var(--ink); background: transparent; }
        .lp-btn-ghost:hover { border-color: color-mix(in srgb, var(--ink) 34%, transparent); }
        .lp-link { font-size: 13.5px; color: var(--ink-muted); padding: 10px 4px; }
        .lp-link:hover { color: var(--ink); }

        .lp-hero { display: grid; grid-template-columns: minmax(0, .95fr) minmax(0, 1.05fr); gap: 48px; align-items: center; padding: 46px 0 70px; }
        .lp-eyebrow {
          display: inline-flex; align-items: center; gap: 8px;
          font-size: 11px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase;
          color: var(--ink-subtle); margin-bottom: 24px;
        }
        .lp-eyebrow::before { content: ''; width: 22px; height: 1px; background: var(--accent); display: block; }
        .lp-h1 {
          font-family: var(--font-prose);
          font-size: clamp(40px, 5.1vw, 68px);
          line-height: 1.03; letter-spacing: -0.024em; font-weight: 500;
          margin: 0; max-width: 13ch;
        }
        .lp-h1 em { font-style: italic; color: var(--accent); }
        .lp-sub {
          font-size: clamp(15px, 1.35vw, 17.5px); line-height: 1.65; color: var(--ink-muted);
          max-width: 46ch; margin: 24px 0 0;
        }
        .lp-cta-row { display: flex; align-items: center; gap: 10px; margin-top: 32px; flex-wrap: wrap; }
        .lp-fine { font-size: 12.5px; color: var(--ink-subtle); margin-top: 18px; }

        .lp-hero-art { position: relative; }
        @keyframes lpFloat { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-7px) } }
        .lp-chip-float {
          position: absolute; z-index: 3; background: var(--surface); color: var(--ink);
          border: 1px solid var(--line); border-radius: 12px; padding: 11px 14px;
          box-shadow: 0 18px 40px -18px rgba(0,0,0,.45);
          display: flex; align-items: center; gap: 9px; font-size: 12.5px; font-weight: 600;
          animation: lpFloat 6s ease-in-out infinite;
        }
        .lp-chip-float .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--ok); }

        .lp-divider { height: 1px; background: var(--line); }

        .lp-section { padding: 74px 0; }
        .lp-h2 {
          font-family: var(--font-prose); font-size: clamp(28px, 3.2vw, 42px);
          line-height: 1.1; letter-spacing: -0.02em; font-weight: 500; margin: 0 0 12px;
        }
        .lp-lede { font-size: 15.5px; line-height: 1.65; color: var(--ink-muted); max-width: 52ch; margin: 0; }

        .lp-cols { display: grid; grid-template-columns: repeat(3, minmax(0,1fr)); gap: 40px; margin-top: 40px; }
        .lp-col h3 { font-size: 14px; font-weight: 700; margin: 0 0 8px; letter-spacing: -0.01em; }
        .lp-col p { font-size: 13.5px; line-height: 1.65; color: var(--ink-muted); margin: 0; }

        .lp-band { background: var(--surface); border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
        .lp-band-in { display: grid; grid-template-columns: minmax(0,1fr) auto; gap: 40px; align-items: center; padding: 66px 0; }
        .lp-foot { display: flex; align-items: center; gap: 12px; padding: 30px 0 56px; font-size: 12px; color: var(--ink-subtle); }

        @media (max-width: 900px) {
          .lp-hero { grid-template-columns: 1fr; gap: 40px; padding-top: 24px; }
          .lp-cols { grid-template-columns: 1fr; gap: 26px; }
          .lp-band-in { grid-template-columns: 1fr; }
          .lp-wrap { padding: 0 22px; }
          .lp-chip-float { display: none; }
        }
        @media (prefers-reduced-motion: reduce) {
          .lp-chip-float { animation: none; }
          .lp-btn:hover { transform: none; }
        }
      `}</style>

      <div className="lp-wrap">
        <nav className="lp-nav">
          <Logo size={26} />
          <span className="lp-nav-name">Greenroom</span>
          <div className="lp-nav-right">
            <ThemeSwitcher compact />
            <a className="lp-link" href="/demo">
              Demo
            </a>
            <a className="lp-btn lp-btn-ghost" href="/signin">
              Sign in
            </a>
            <a className="lp-btn lp-btn-primary" href="/signup">
              Sign up
            </a>
          </div>
        </nav>

        <header className="lp-hero">
          <div>
            <div className="lp-eyebrow">For freelancers and small studios</div>
            <h1 className="lp-h1">
              The week is planned. <em>You</em> decide if it goes.
            </h1>
            <p className="lp-sub">
              Greenroom reads a Buffer account, writes down what it is for and how it sounds, then
              fills the week inside the posting schedule that account already keeps. Every post lands
              in Buffer as a draft. Your client approves it from one link.
            </p>
            <div className="lp-cta-row">
              <a className="lp-btn lp-btn-primary" href="/signup">
                Sign up
              </a>
              <a className="lp-btn lp-btn-ghost" href="/signin">
                Sign in
              </a>
              <a className="lp-link" href="/demo">
                Or look at the demo
              </a>
            </div>
            <p className="lp-fine">No password. Buffer handles the sign in and Greenroom never sees it.</p>
          </div>

          <div className="lp-hero-art">
            <div className="lp-chip-float" style={{ top: 18, right: -14 }}>
              <span className="dot" />
              Client approved 3 of 6
            </div>
            <HeroWindow />
          </div>
        </header>

        <div className="lp-divider" />
      </div>

      <section className="lp-section">
        <div className="lp-wrap">
          <h2 className="lp-h2">What happens after you connect</h2>
          <p className="lp-lede">Four steps, in this order, on a real account.</p>
          <ScrollDemo />
        </div>
      </section>

      <div className="lp-band">
        <div className="lp-wrap">
          <section className="lp-section" style={{ padding: '0' }}>
            <div style={{ paddingTop: 92 }}>
              <h2 className="lp-h2">What it will not do</h2>
            </div>
            <div className="lp-cols">
              <div className="lp-col">
                <h3>It will not publish</h3>
                <p>
                  Every post is created in Buffer as a draft. Sending it, and scheduling it, stay a
                  person&apos;s decision.
                </p>
              </div>
              <div className="lp-col">
                <h3>It will not invent a number</h3>
                <p>
                  Drafts are written from the account&apos;s own posts and its own description. If the
                  account never said it, the draft does not either.
                </p>
              </div>
              <div className="lp-col">
                <h3>It will not write the week six times</h3>
                <p>
                  Each slot gets a different subject from the account&apos;s list, and the drafts
                  already written go back into the next prompt.
                </p>
              </div>
            </div>
            <div style={{ height: 92 }} />
          </section>
        </div>
      </div>

      <div className="lp-wrap">
        <section className="lp-section">
          <div className="lp-band-in">
            <div>
              <h2 className="lp-h2" style={{ marginBottom: 14 }}>
                Connect a Buffer account and see the week.
              </h2>
              <p className="lp-lede">
                Sign up takes one question and one Buffer login. If you have connected before, sign in
                instead and the account type comes back with you.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <a className="lp-btn lp-btn-primary" href="/signup">
                Sign up
              </a>
              <a className="lp-btn lp-btn-ghost" href="/signin">
                Sign in
              </a>
              <a className="lp-btn lp-btn-ghost" href="/demo">
                See the demo
              </a>
            </div>
          </div>
        </section>

        <footer className="lp-foot">
          <Logo size={18} />
          Greenroom reads and writes through the Buffer API. It does not store your Buffer password,
          and nothing publishes without a person sending it.
        </footer>
      </div>
    </main>
  )
}
