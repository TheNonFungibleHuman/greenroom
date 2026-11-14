import Logo from '@/components/Logo'
import ScrollDemo from '@/components/landing/ScrollDemo'

/**
 * The landing page.
 *
 * Editorial rather than app-like: a serif headline, a lot of space, one accent, and
 * the product shown at the size it is actually used. It does not inherit the app's
 * themes on purpose. The product has four palettes; the page that introduces it
 * should have one, and it should be calm enough to let the screenshots of the app
 * carry the colour.
 */
export default function Landing() {
  return (
    <main className="lp">
      <style>{`
        .lp {
          --lp-bg: #faf7f1;
          --lp-ink: #171310;
          --lp-muted: #6b6157;
          --lp-line: rgba(23, 19, 16, 0.13);
          --lp-accent: #d9502a;
          --lp-card: #ffffff;
          /* Shared components (the logo) read the app's variables. */
          --ink: #171310;
          --accent: #d9502a;
          --surface: #ffffff;
          --line: rgba(23, 19, 16, 0.13);
          --lp-serif: 'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, 'Times New Roman', serif;
          background: var(--lp-bg);
          color: var(--lp-ink);
          min-height: 100svh;
          font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif;
          -webkit-font-smoothing: antialiased;
        }
        .lp a { color: inherit; text-decoration: none; }
        .lp-nav {
          display: flex; align-items: center; gap: 12px;
          padding: 22px 40px; max-width: 1240px; margin: 0 auto;
        }
        .lp-nav-links { margin-left: auto; display: flex; align-items: center; gap: 8px; }
        .lp-btn {
          display: inline-flex; align-items: center; gap: 8px;
          padding: 11px 20px; border-radius: 100px; font-size: 14px; font-weight: 600;
          border: 1px solid transparent; cursor: pointer; transition: transform .16s ease, background .16s ease, border-color .16s ease;
        }
        .lp-btn:hover { transform: translateY(-1px); }
        .lp-btn-primary { background: var(--lp-accent); color: #fff; }
        .lp-btn-primary:hover { background: #c44522; }
        .lp-btn-ghost { border-color: var(--lp-line); color: var(--lp-ink); background: transparent; }
        .lp-btn-ghost:hover { border-color: rgba(23,19,16,.3); }
        .lp-quiet { font-size: 13.5px; color: var(--lp-muted); padding: 11px 6px; }
        .lp-quiet:hover { color: var(--lp-ink); }

        .lp-hero { max-width: 1240px; margin: 0 auto; padding: 64px 40px 40px; }
        .lp-eyebrow {
          font-size: 11.5px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase;
          color: var(--lp-accent); margin-bottom: 26px;
        }
        .lp-h1 {
          font-family: var(--lp-serif);
          font-size: clamp(42px, 6.4vw, 82px);
          line-height: 1.02; letter-spacing: -0.028em; font-weight: 400;
          max-width: 15ch; margin: 0;
        }
        .lp-sub {
          font-size: clamp(16px, 1.6vw, 19px); line-height: 1.62; color: var(--lp-muted);
          max-width: 56ch; margin: 26px 0 0;
        }
        .lp-cta-row { display: flex; align-items: center; gap: 10px; margin-top: 34px; flex-wrap: wrap; }
        .lp-fine { font-size: 12.5px; color: var(--lp-muted); margin-top: 16px; }

        .lp-rule { max-width: 1240px; margin: 72px auto 0; padding: 0 40px; }
        .lp-rule hr { border: 0; border-top: 1px solid var(--lp-line); margin: 0; }

        .lp-section { max-width: 1240px; margin: 0 auto; padding: 84px 40px; }
        .lp-h2 {
          font-family: var(--lp-serif); font-size: clamp(30px, 3.6vw, 46px);
          line-height: 1.1; letter-spacing: -0.02em; font-weight: 400; margin: 0 0 12px;
        }
        .lp-lede { font-size: 16.5px; line-height: 1.62; color: var(--lp-muted); max-width: 54ch; margin: 0; }

        .lp-demo { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, .85fr); gap: 64px; margin-top: 56px; align-items: start; }
        .lp-demo-window { position: sticky; top: 96px; }
        .lp-demo-steps { display: flex; flex-direction: column; gap: 18vh; padding: 6vh 0 16vh; }

        .lp-step { opacity: .32; transition: opacity .32s ease, transform .32s ease; transform: translateY(4px); }
        .lp-step.is-active { opacity: 1; transform: none; }
        .lp-step-kicker { font-size: 11px; font-weight: 700; letter-spacing: .13em; text-transform: uppercase; color: var(--lp-accent); margin-bottom: 10px; }
        .lp-step h3 { font-family: var(--lp-serif); font-size: 25px; line-height: 1.2; letter-spacing: -0.015em; font-weight: 400; margin: 0 0 10px; }
        .lp-step p { font-size: 14.5px; line-height: 1.65; color: var(--lp-muted); margin: 0; max-width: 40ch; }

        .lp-win {
          background: var(--lp-card); border-radius: 14px; overflow: hidden;
          border: 1px solid var(--lp-line);
          box-shadow: 0 1px 2px rgba(23,19,16,.04), 0 24px 60px -20px rgba(23,19,16,.28);
        }
        .lp-win-bar {
          display: flex; align-items: center; gap: 7px; padding: 12px 15px;
          border-bottom: 1px solid var(--lp-line); background: #f6f2ea;
        }
        .lp-dot { width: 10px; height: 10px; border-radius: 50%; background: #dcd4c7; }
        .lp-win-title { margin-left: 10px; font-size: 11.5px; color: var(--lp-muted); letter-spacing: .02em; }
        .lp-win-body { padding: 22px; min-height: 330px; }

        @keyframes lpIn { from { opacity: 0; transform: translateY(7px) } to { opacity: 1; transform: none } }
        .lp-pane { animation: lpIn .42s cubic-bezier(.2,.7,.3,1) both; }
        .lp-pane-head { font-size: 15px; font-weight: 650; letter-spacing: -0.01em; margin-bottom: 16px; }
        .lp-lab { font-size: 10px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: #9a9083; margin: 16px 0 7px; }
        .lp-rows { display: flex; flex-direction: column; gap: 1px; background: var(--lp-line); border: 1px solid var(--lp-line); border-radius: 10px; overflow: hidden; }
        .lp-row { display: flex; align-items: center; gap: 12px; padding: 12px 14px; background: var(--lp-card); font-size: 13px; }
        .lp-row-name { font-weight: 600; min-width: 92px; }
        .lp-row-count { color: var(--lp-muted); }
        .lp-row-times { margin-left: auto; font-size: 11.5px; color: #9a9083; font-variant-numeric: tabular-nums; }
        .lp-pane-foot { margin-top: 14px; font-size: 11.5px; color: #9a9083; }
        .lp-brief { font-size: 13.5px; line-height: 1.55; margin: 0; color: var(--lp-ink); }
        .lp-chips { display: flex; flex-wrap: wrap; gap: 6px; }
        .lp-chip { font-size: 11.5px; padding: 4px 10px; border-radius: 100px; background: #f2ede4; color: var(--lp-muted); }
        .lp-posts { display: flex; flex-direction: column; gap: 7px; }
        .lp-post { display: flex; align-items: center; gap: 10px; font-size: 12.5px; padding: 9px 0; border-bottom: 1px solid var(--lp-line); }
        .lp-lamp { width: 8px; height: 8px; border-radius: 50%; background: #e0a33a; flex: 0 0 auto; }
        .lp-post-day { min-width: 46px; font-weight: 600; color: var(--lp-muted); font-size: 11.5px; }
        .lp-post-text { flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
        .lp-post-pillar { font-size: 10.5px; color: #9a9083; background: #f2ede4; padding: 2px 8px; border-radius: 100px; }
        .lp-post-time { font-size: 11px; color: #9a9083; font-variant-numeric: tabular-nums; }
        .lp-client { display: flex; flex-direction: column; gap: 12px; }
        .lp-client-post { border: 1px solid var(--lp-line); border-radius: 10px; padding: 13px 15px; }
        .lp-client-who { font-size: 10.5px; color: #9a9083; margin-bottom: 6px; }
        .lp-client-post p { margin: 0; font-size: 13px; line-height: 1.55; }
        .lp-note { background: #f6f2ea; border-radius: 10px; padding: 11px 13px; font-size: 12.5px; line-height: 1.5; }
        .lp-note-who { font-size: 10.5px; font-weight: 700; color: var(--lp-muted); margin-bottom: 4px; }
        .lp-approve { align-self: flex-start; background: var(--lp-ink); color: #fff; font-size: 12.5px; font-weight: 600; padding: 9px 18px; border-radius: 100px; }

        .lp-cols { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 44px; margin-top: 44px; }
        .lp-col h3 { font-size: 14.5px; font-weight: 650; margin: 0 0 8px; }
        .lp-col p { font-size: 14px; line-height: 1.62; color: var(--lp-muted); margin: 0; }

        .lp-band { background: #f2ede4; }
        .lp-band-inner { max-width: 1240px; margin: 0 auto; padding: 76px 40px; display: grid; grid-template-columns: minmax(0,1fr) minmax(0,1fr); gap: 56px; align-items: center; }
        .lp-cta-h { font-family: var(--lp-serif); font-size: clamp(30px, 3.8vw, 50px); line-height: 1.08; letter-spacing: -0.022em; font-weight: 400; margin: 0 0 14px; }
        .lp-foot { max-width: 1240px; margin: 0 auto; padding: 34px 40px 60px; display: flex; align-items: center; gap: 14px; font-size: 12px; color: var(--lp-muted); }

        @media (max-width: 940px) {
          .lp-demo { grid-template-columns: 1fr; gap: 34px; }
          .lp-demo-window { position: static; }
          .lp-demo-steps { gap: 64px; padding: 0; }
          .lp-step { opacity: 1; transform: none; }
          .lp-cols { grid-template-columns: 1fr; gap: 28px; }
          .lp-band-inner { grid-template-columns: 1fr; gap: 28px; }
          .lp-hero, .lp-section, .lp-band-inner, .lp-foot, .lp-nav { padding-left: 22px; padding-right: 22px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .lp-pane { animation: none; }
          .lp-step { transition: none; }
          .lp-btn:hover { transform: none; }
        }
      `}</style>

      <nav className="lp-nav">
        <Logo size={26} />
        <span style={{ fontSize: 17, fontWeight: 600, letterSpacing: '-0.02em' }}>Greenroom</span>
        <div className="lp-nav-links">
          <a className="lp-quiet" href="/demo">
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
        <div className="lp-eyebrow">For freelancers and small studios</div>
        <h1 className="lp-h1">Fill a client&apos;s calendar in one sitting.</h1>
        <p className="lp-sub">
          Greenroom reads a Buffer account, writes down what it is for and how it sounds, then fills
          the week inside the posting schedule that account already keeps. You edit the drafts. Your
          client approves them from one link.
        </p>
        <div className="lp-cta-row">
          <a className="lp-btn lp-btn-primary" href="/signup">
            Sign up
          </a>
          <a className="lp-btn lp-btn-ghost" href="/signin">
            Sign in
          </a>
          <a className="lp-quiet" href="/demo">
            Or look at the demo
          </a>
        </div>
        <p className="lp-fine">No password. Buffer handles the sign in, and Greenroom never sees it.</p>
      </header>

      <div className="lp-rule">
        <hr />
      </div>

      <section className="lp-section">
        <h2 className="lp-h2">What happens after you connect</h2>
        <p className="lp-lede">
          Four steps, in this order, on a real account.
        </p>
        <ScrollDemo />
      </section>

      <section className="lp-section" style={{ paddingTop: 0 }}>
        <h2 className="lp-h2">What it will not do</h2>
        <div className="lp-cols">
          <div className="lp-col">
            <h3>It will not publish</h3>
            <p>
              Every post is created in Buffer as a draft. Sending it is a person&apos;s decision, and
              so is scheduling it.
            </p>
          </div>
          <div className="lp-col">
            <h3>It will not invent a number</h3>
            <p>
              The drafts are written from the account&apos;s own posts and its own description. If the
              account never said it, the draft does not either.
            </p>
          </div>
          <div className="lp-col">
            <h3>It will not write the week six times</h3>
            <p>
              Each slot gets a different subject from the account&apos;s list, and the drafts already
              written go back into the next prompt.
            </p>
          </div>
        </div>
      </section>

      <div className="lp-band">
        <div className="lp-band-inner">
          <div>
            <h2 className="lp-cta-h">Connect a Buffer account and see the week.</h2>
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
      </div>

      <footer className="lp-foot">
        <Logo size={18} />
        Greenroom reads and writes through the Buffer API. It does not store your Buffer password.
      </footer>
    </main>
  )
}
