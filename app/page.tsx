import './landing.css'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import Logo from '@/components/Logo'
import ThemeSwitcher from '@/components/ThemeSwitcher'
import WaitingPostGate from '@/components/landing/WaitingPostGate'
import LoopStepper from '@/components/landing/LoopStepper'
import ScrollMotion from '@/components/landing/ScrollMotion'
import ShotDemo from '@/components/landing/ShotDemo'
import { getSession } from '@/lib/session'

export const dynamic = 'force-dynamic'

const BROKEN_CHANNELS = [
  {
    title: 'Email thread',
    body: 'Replies split across threads and half the copy stalls.',
  },
  {
    title: 'Shared doc',
    body: 'Edits stack in comments while another draft waits.',
  },
  {
    title: 'Direct message',
    body: 'Clients send voice notes and details get missed.',
  },
]

const CHANNEL_LIMITS = [
  { channel: 'LinkedIn', limit: '3,000' },
  { channel: 'X', limit: '280' },
  { channel: 'Instagram', limit: '2,196' },
  { channel: 'Threads', limit: '500' },
]

const REFUSALS = [
  {
    title: 'Publish without approval',
    body: 'Drafts enter your queue only after approval.',
  },
  {
    title: 'Invent a number',
    body: 'Demo posts show sample copy with zero fabricated metrics.',
  },
  {
    title: 'See your password',
    body: 'Login runs through Buffer OAuth and disconnects anytime.',
  },
]

/**
 * The demo door is a POST, so it is a real form rather than a `<Link>`: Next prefetches
 * links with a GET, which must never have a side effect.
 */
const demoSubmitStyle = {
  border: 0,
  fontFamily: 'inherit',
  cursor: 'pointer',
} as const

const navDemoSubmitStyle = {
  ...demoSubmitStyle,
  background: 'none',
  paddingInline: 0,
} as const

const footerDemoSubmitStyle = {
  ...demoSubmitStyle,
  background: 'none',
  display: 'inline-flex',
  alignItems: 'center',
  minHeight: 44,
  padding: 0,
  fontSize: 'var(--text-body)',
  fontWeight: 500,
  color: 'var(--ink-muted)',
  textAlign: 'left',
  whiteSpace: 'nowrap',
} as const

export default async function HomePage() {
  const session = await getSession()
  if (session.mode === 'real' && session.tokens?.access) redirect('/week')

  return (
    <div className="gr-shell">
      <ScrollMotion />
      <a href="#main" className="gr-skip">
        Skip to content
      </a>

      <header className="gr-header">
        <div className="gr-container gr-nav">
          <Link href="/" className="gr-brand" aria-label="Greenroom home">
            <Logo size={24} />
            <span>Greenroom</span>
          </Link>

          <div className="gr-nav-right">
            <ThemeSwitcher compact />
            <nav className="gr-nav-links" aria-label="Primary">
              <form method="post" action="/demo" style={{ display: 'contents' }}>
                <button type="submit" className="gr-nav-link" style={navDemoSubmitStyle}>
                  Demo
                </button>
              </form>
              <Link href="/signin" className="gr-nav-link">
                Sign in
              </Link>
              <Link href="/signup" className="gr-nav-cta">
                Sign up
              </Link>
            </nav>
          </div>
        </div>
      </header>

      <main id="main" tabIndex={-1}>
        {/* 1. Hero — Editorial cue-light story + interactive Gestalt Hero Desk */}
        <section className="gr-hero">
          <div
            className="gr-hero-backdrop"
            data-slot="hero-plate"
            data-alt="Monochrome architectural greenroom threshold and grazing studio light"
            aria-hidden="true"
          >
            <img
              className="gr-hero-plate"
              src="/landing/hero-greenroom.png"
              alt=""
              width={1376}
              height={768}
              fetchPriority="high"
              decoding="async"
            />
          </div>

          <div className="gr-container gr-hero-grid">
            <div className="gr-hero-copy">
              <div className="gr-hero-eyebrow">
                <span className="gr-chip" data-tone="wait">
                  Cue-light approval for Buffer
                </span>
              </div>
              <h1>Get client approval before Buffer.</h1>
              <p className="gr-lead">
                Plan your client’s social week. Posts hold as Buffer drafts under an amber cue
                light until approved.
              </p>
              <div className="gr-hero-actions">
                <Link href="/signup" className="gr-btn">
                  Sign up
                </Link>
                <form method="post" action="/demo" style={{ display: 'contents' }}>
                  <button type="submit" className="gr-btn-ghost" style={demoSubmitStyle}>
                    Try the live demo
                  </button>
                </form>
              </div>
              <p className="gr-hero-note">Free to use. Connects through Buffer OAuth.</p>
            </div>

            <div className="gr-hero-visual">
              <WaitingPostGate variant="hero" />
            </div>
          </div>
        </section>

        {/* 2. Why approval breaks */}
        <section className="gr-broken" aria-labelledby="broken-title">
          <div className="gr-container">
            <div className="gr-head-block" data-reveal="">
              <h2 id="broken-title">Approval breaks in threads and docs</h2>
              <p className="gr-lead">
                When sign off scatters, nobody knows which draft is live.
              </p>
            </div>

            <div className="gr-broken-grid">
              {BROKEN_CHANNELS.map((item, idx) => (
                <article
                  key={item.title}
                  className="gr-broken-item"
                  data-reveal=""
                  data-reveal-delay={String(idx)}
                >
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 3. The four-step loop */}
        <section id="loop" className="gr-loop" aria-labelledby="loop-title">
          <LoopStepper />
        </section>

        {/* 4. The client review surface */}
        <section id="client" className="gr-client" aria-labelledby="client-title">
          <div className="gr-container">
            <div className="gr-head-block" data-reveal="">
              <h2 id="client-title">One link, and no Buffer account</h2>
              <p className="gr-lead">
                Clients open the week, leave notes, and click approve.
              </p>
            </div>

            <ShotDemo
              kind="client"
              slot="client-view"
              className="gr-shot"
              caption="Interactive demo: Dana Whitfield’s review link (/r/meridian) for Meridian Travel."
            />
          </div>
        </section>

        {/* 5. Preflight checks and manual Write one composer */}
        <section id="craft" className="gr-craft" aria-labelledby="craft-title">
          <div className="gr-container">
            <div className="gr-head-block" data-reveal="">
              <h2 id="craft-title">Every channel previewed and checked</h2>
              <p className="gr-lead">
                UTF-16 limits, daily caps, and visuals checked before anyone reviews.
              </p>
            </div>

            <div className="gr-craft-rows">
              <div className="gr-craft-split">
                <ShotDemo
                  kind="preflight"
                  slot="preflight-view"
                  caption="Interactive demo: Threads preflight checks, daily cap, and live UTF-16 ruler."
                />

                <div className="gr-craft-spec" data-reveal="" data-reveal-delay="1">
                  <dl className="gr-limits">
                    {CHANNEL_LIMITS.map((row) => (
                      <div key={row.channel} className="gr-limit-row">
                        <dt>{row.channel}</dt>
                        <dd>{row.limit}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="gr-craft-note">Over the limit locks Send to review.</p>
                </div>
              </div>

              <div className="gr-craft-split is-composer">
                <div className="gr-craft-copy" data-reveal="">
                  <h3>Write without AI</h3>
                  <p>
                    Skip AI anytime. Pick channels and watch live previews update together.
                  </p>
                </div>

                <ShotDemo
                  kind="composer"
                  slot="composer-view"
                  caption="Interactive demo: Write one manual composer across LinkedIn, X, and Threads."
                />
              </div>
            </div>
          </div>
        </section>

        {/* 6. Two modes */}
        <section id="modes" className="gr-modes" aria-labelledby="modes-title">
          <div className="gr-container">
            <div className="gr-head-block" data-reveal="">
              <h2 id="modes-title">Client gate or your own queue</h2>
              <p className="gr-lead">Client gate or solo queue, same checks.</p>
            </div>

            <div className="gr-modes-grid">
              <article className="gr-mode-card" data-reveal="" data-reveal-delay="0">
                <div className="gr-mode-head">
                  <h3>Client work</h3>
                  <span className="gr-chip" data-tone="wait">
                    Gate active
                  </span>
                </div>
                <p className="gr-mode-copy">
                  Posts hold as Buffer drafts until approved on the shared link.
                </p>
                <dl className="gr-mode-spec">
                  <div className="gr-mode-row">
                    <dt>Gate</dt>
                    <dd>Client link approval</dd>
                  </div>
                  <div className="gr-mode-row">
                    <dt>Queue</dt>
                    <dd>Waits as Buffer draft</dd>
                  </div>
                </dl>
              </article>

              <article className="gr-mode-card" data-reveal="" data-reveal-delay="1">
                <div className="gr-mode-head">
                  <h3>Just me</h3>
                  <span className="gr-chip" data-tone="ok">
                    Direct queue
                  </span>
                </div>
                <p className="gr-mode-copy">
                  Same preflight checks, straight to your Buffer queue.
                </p>
                <dl className="gr-mode-spec">
                  <div className="gr-mode-row">
                    <dt>Gate</dt>
                    <dd>Skipped</dd>
                  </div>
                  <div className="gr-mode-row">
                    <dt>Queue</dt>
                    <dd>Scheduled straight to Buffer</dd>
                  </div>
                </dl>
              </article>
            </div>
          </div>
        </section>

        {/* 7. Three refusals */}
        <section className="gr-refusals" aria-labelledby="refusals-title">
          <div className="gr-container">
            <div className="gr-head-block" data-reveal="">
              <h2 id="refusals-title">Three things Greenroom will not do</h2>
            </div>

            <ul className="gr-rows">
              {REFUSALS.map((item, idx) => (
                <li
                  key={item.title}
                  className="gr-row"
                  data-reveal=""
                  data-reveal-delay={String(idx)}
                >
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 8. Close */}
        <section className="gr-close" aria-labelledby="close-title">
          <div className="gr-container gr-close-grid">
            <div className="gr-close-copy" data-reveal="">
              <h2 id="close-title">Connect Buffer and share the week</h2>
              <p className="gr-lead">Free to use. One Buffer login, then your week.</p>
              <div className="gr-close-actions">
                <Link href="/signup" className="gr-btn">
                  Sign up
                </Link>
                <form method="post" action="/demo" style={{ display: 'contents' }}>
                  <button type="submit" className="gr-btn-ghost" style={demoSubmitStyle}>
                    Try the live demo
                  </button>
                </form>
                <Link href="/signin" className="gr-text-link">
                  Sign in
                </Link>
              </div>
            </div>

            <div className="gr-close-visual" data-reveal="" data-reveal-delay="1">
              <WaitingPostGate variant="passed" />
            </div>
          </div>
        </section>
      </main>

      <footer className="gr-footer">
        <div className="gr-container">
          <div className="gr-footer-top">
            <div className="gr-footer-brand">
              <Link href="/" className="gr-footer-lockup" aria-label="Greenroom home">
                <Logo size={28} />
                <span>Greenroom</span>
              </Link>
              <p className="gr-footer-statement">
                Plan the week, hold for client sign off, then hand it to Buffer.
              </p>
              <div className="gr-footer-theme">
                <ThemeSwitcher compact />
              </div>
            </div>

            <div className="gr-footer-cols">
              <nav className="gr-footer-col" aria-label="Start">
                <p className="gr-footer-heading">Start</p>
                <Link href="/signup">Sign up</Link>
                <form method="post" action="/demo" style={{ display: 'contents' }}>
                  <button type="submit" style={footerDemoSubmitStyle}>
                    Try the live demo
                  </button>
                </form>
                <Link href="/signin">Sign in</Link>
              </nav>

              <nav className="gr-footer-col" aria-label="Overview">
                <p className="gr-footer-heading">Overview</p>
                <a href="#loop">The loop</a>
                <a href="#client">Client link</a>
                <a href="#craft">Preflight</a>
                <a href="#modes">Two modes</a>
              </nav>
            </div>
          </div>

          <div className="gr-footer-bottom">
            <p className="gr-footer-truth">Greenroom reads and writes through the Buffer API.</p>
            <p className="gr-footer-free">Free to use.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
