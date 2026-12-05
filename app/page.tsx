import './landing.css'
import Link from 'next/link'
import Logo from '@/components/Logo'
import JuiceLandingMotion from '@/components/landing/JuiceLandingMotion'
import {
  HeroPainterlyStage,
  WhyAiDraftsCard,
  WhyShareLinkCard,
} from '@/components/landing/InteractiveStages'

function BufferMark({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <path d="M12 3L3 7.5L12 12L21 7.5L12 3Z" fill="currentColor" />
      <path
        d="M3 12L12 16.5L21 12"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M3 16.5L12 21L21 16.5"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function CalendarIcon({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect
        x="3.5"
        y="5"
        width="17"
        height="15.5"
        rx="3.5"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <path d="M8 3.2V6.5M16 3.2V6.5M3.5 10H20.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      <circle cx="9.5" cy="14.5" r="1.4" fill="currentColor" />
      <circle cx="14.5" cy="14.5" r="1.4" fill="currentColor" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
      <path
        d="M3.2 8.4L6.5 11.6L12.8 4.8"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export default function HomePage() {
  const heroLine1 = [
    { word: 'Easy', ink: true },
    { word: 'Client', ink: false },
    { word: 'Approval', ink: false },
  ]
  const heroLine2 = [
    { word: 'Without', ink: false },
    { word: 'The', ink: false },
    { word: 'Friction', ink: false },
  ]

  return (
    <div className="gr-juice-root">
      <JuiceLandingMotion />
      <a href="#main" className="gr-j-skip">
        Skip to content
      </a>

      {/* Navigation */}
      <header className="gr-j-header">
        <div className="gr-j-container gr-j-nav">
          <Link href="/" className="gr-j-brand" aria-label="Greenroom home">
            <Logo size={28} />
            <span>Greenroom</span>
          </Link>

          <nav className="gr-j-nav-center" aria-label="Sections">
            <a href="#features" className="gr-j-nav-link">
              Product
            </a>
            <a href="#buffer" className="gr-j-nav-link">
              Buffer Sync
            </a>
            <a href="#why" className="gr-j-nav-link">
              Why Greenroom
            </a>
          </nav>

          <div className="gr-j-nav-actions">
            <form method="post" action="/demo" style={{ display: 'contents' }}>
              <button type="submit" className="gr-j-nav-btn-text">
                Demo
              </button>
            </form>
            <Link href="/signin" className="gr-j-nav-link">
              Log in
            </Link>
            <Link href="/signup" className="gr-j-pill gr-j-pill-sm gr-j-pill-dark">
              Sign up
            </Link>
          </div>
        </div>
      </header>

      <main id="main" tabIndex={-1}>
        {/* Section 1: Hero */}
        <section className="gr-j-hero">
          <div className="gr-j-container">
            <div className="gr-j-hero-copy">
              <h1
                className="gr-j-hero-title"
                aria-label="Easy Client Approval Without The Friction"
              >
                <span className="gr-j-hero-title-line" aria-hidden="true">
                  {heroLine1.map((item, idx) => (
                    <span key={item.word}>
                      <span className="gr-j-word-mask">
                        <span
                          className={`gr-j-word-inner${item.ink ? ' gr-j-word-ink' : ''}`}
                        >
                          {item.word}
                        </span>
                      </span>
                      {idx < heroLine1.length - 1 ? ' ' : ''}
                    </span>
                  ))}
                </span>
                <span className="gr-j-hero-title-line" aria-hidden="true">
                  {heroLine2.map((item, idx) => (
                    <span key={item.word}>
                      <span className="gr-j-word-mask">
                        <span className="gr-j-word-inner">{item.word}</span>
                      </span>
                      {idx < heroLine2.length - 1 ? ' ' : ''}
                    </span>
                  ))}
                </span>
              </h1>

              <p className="gr-j-hero-lead">
                Greenroom connects to Buffer to remove the friction of chasing client approvals
                for freelancers—with AI first drafts and personal accounts built right in.
              </p>

              <div className="gr-j-cta-row">
                <Link href="/signup" className="gr-j-pill gr-j-pill-lime">
                  Get started
                </Link>
                <form method="post" action="/demo" style={{ display: 'contents' }}>
                  <button type="submit" className="gr-j-pill gr-j-pill-dark">
                    Try the live demo
                  </button>
                </form>
              </div>
            </div>

            <HeroPainterlyStage />
          </div>
        </section>

        {/* Section 2: Features */}
        <section id="features" className="gr-j-section" aria-labelledby="features-heading">
          <div className="gr-j-container">
            <div className="gr-j-section-head gr-j-section-head--left">
              <h2 id="features-heading" className="gr-j-section-title">
                No more awkward messages
                <span className="gr-j-section-title-muted">Just send a link</span>
              </h2>
            </div>

            <div className="gr-j-features-grid" data-j-features-grid="">
              {/* Card 1: Cyan */}
              <article className="gr-j-feature-card gr-j-card-cyan" data-j-feature="">
                <div className="gr-j-feature-copy">
                  <div className="gr-j-feature-badge" aria-hidden="true">
                    <span className="gr-j-orb gr-j-orb--four" />
                  </div>
                  <h3 className="gr-j-feature-title">Draft with AI</h3>
                  <p className="gr-j-feature-desc">
                    Turn your client’s past posts and voice notes into a full week of on-voice
                    first drafts—or write manually anytime.
                  </p>
                </div>

                <div className="gr-j-feature-visual">
                  <div className="gr-j-mini-card">
                    <div className="gr-j-mini-row">
                      <span className="gr-j-mini-tag">LinkedIn</span>
                      <span className="gr-j-mini-sub gr-j-num">184 / 3,000</span>
                    </div>
                    <p className="gr-j-mini-prose">
                      “Good travel planning starts long before the airport. Here is how we pick
                      every local guide.”
                    </p>
                  </div>
                </div>
              </article>

              {/* Card 2: Warm linen */}
              <article className="gr-j-feature-card gr-j-card-linen" data-j-feature="">
                <div className="gr-j-feature-copy">
                  <div className="gr-j-feature-badge gr-j-feature-badge--lime" aria-hidden="true">
                    <Logo size={24} />
                  </div>
                  <h3 className="gr-j-feature-title">Share a link</h3>
                  <p className="gr-j-feature-desc">
                    Send one clean review URL. Your client sees the week without needing a Buffer
                    seat or password.
                  </p>
                </div>

                <div className="gr-j-feature-visual">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div className="gr-j-lime-badge">
                      <Logo size={22} />
                    </div>
                    <span className="gr-j-mini-sub" style={{ fontWeight: 600, color: '#080808' }}>
                      /r/meridian
                    </span>
                  </div>
                  <div className="gr-j-mini-card">
                    <div className="gr-j-mini-row">
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600 }}>
                        <BufferMark size={15} />
                        Buffer draft
                      </span>
                      <span className="gr-j-mini-tag">Ready</span>
                    </div>
                    <span className="gr-j-mini-sub gr-j-num">4 posts · Oct 14 – Oct 18</span>
                  </div>
                </div>
              </article>

              {/* Card 3: Pink */}
              <article className="gr-j-feature-card gr-j-card-pink" data-j-feature="">
                <div className="gr-j-feature-copy">
                  <div className="gr-j-feature-badge" aria-hidden="true">
                    <span className="gr-j-orb gr-j-orb--orange" />
                  </div>
                  <h3 className="gr-j-feature-title">Client reviews</h3>
                  <p className="gr-j-feature-desc">
                    Comments stay attached to the exact post instead of getting buried in email
                    chains and voice notes.
                  </p>
                </div>

                <div className="gr-j-feature-visual">
                  <div className="gr-j-mini-card">
                    <div className="gr-j-mini-row">
                      <span style={{ fontSize: 12.5, fontWeight: 600, color: '#080808' }}>
                        Dana left a note
                      </span>
                      <span className="gr-j-dot gr-j-dot-amber" aria-hidden="true" />
                    </div>
                    <p className="gr-j-mini-prose">
                      “Love the opening line—swap ‘autumn’ for ‘October’ and we are set.”
                    </p>
                  </div>
                </div>
              </article>

              {/* Card 4: Mint */}
              <article className="gr-j-feature-card gr-j-card-mint" data-j-feature="">
                <div className="gr-j-feature-copy">
                  <div className="gr-j-feature-badge" aria-hidden="true">
                    <span className="gr-j-orb gr-j-orb--lilac" />
                  </div>
                  <h3 className="gr-j-feature-title">Approve</h3>
                  <p className="gr-j-feature-desc">
                    One click clears the cue light and promotes every approved draft straight into
                    your Buffer queue.
                  </p>
                </div>

                <div className="gr-j-feature-visual">
                  <div className="gr-j-cal-badge">
                    <CalendarIcon size={20} />
                  </div>
                  <div className="gr-j-mini-card-dark">
                    <div className="gr-j-mini-row">
                      <span style={{ fontSize: 13.5, fontWeight: 600 }}>Time to post!</span>
                      <span className="gr-j-dot gr-j-dot-green" aria-hidden="true" />
                    </div>
                    <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.74)' }}>
                      Scheduled to Buffer · Tue 10:00 AM
                    </span>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* Section 3: Works with Buffer */}
        <section id="buffer" className="gr-j-section" aria-labelledby="buffer-heading">
          <div className="gr-j-container">
            <div className="gr-j-section-head">
              <h2 id="buffer-heading" className="gr-j-section-title">
                Works with Buffer
              </h2>
              <p className="gr-j-section-lead">
                Connect your Buffer account once through OAuth. Greenroom reads your channels and
                schedules, holds drafts for sign-off, and syncs approved posts straight back.
              </p>
              <div className="gr-j-cta-row">
                <Link href="/signup" className="gr-j-pill gr-j-pill-lime">
                  Get started
                </Link>
                <form method="post" action="/demo" style={{ display: 'contents' }}>
                  <button type="submit" className="gr-j-pill gr-j-pill-dark">
                    Try the live demo
                  </button>
                </form>
              </div>
            </div>

            <div className="gr-j-buffer-stage-wrap">
              <div className="gr-j-buffer-stage" data-j-buffer-stage="">
                <img
                  src="/landing/scene-1.jpg"
                  alt="Painterly sunlit garden scene with wildflowers and a wooden fence"
                  width={1536}
                  height={796}
                  className="gr-j-buffer-painting"
                  data-j-buffer-img=""
                  loading="lazy"
                  decoding="async"
                />

                <div className="gr-j-handoff-window" data-j-handoff-window="">
                  <div className="gr-j-handoff-head">
                    <div className="gr-j-handoff-pair">
                      <Logo size={22} />
                      <span>Greenroom</span>
                      <span className="gr-j-handoff-arrow" aria-hidden="true">
                        →
                      </span>
                      <BufferMark size={19} />
                      <span>Buffer Queue</span>
                    </div>
                    <span className="gr-j-sync-pill">
                      <span className="gr-j-dot gr-j-dot-green" aria-hidden="true" />
                      Auto-sync active
                    </span>
                  </div>

                  <div className="gr-j-handoff-list">
                    <div className="gr-j-handoff-item">
                      <span className="gr-j-check-lime" data-j-check="" aria-hidden="true">
                        <CheckIcon />
                      </span>
                      <div className="gr-j-handoff-text">
                        <span className="gr-j-handoff-title">
                          LinkedIn · Q4 studio notes &amp; booking window
                        </span>
                        <span className="gr-j-handoff-meta gr-j-num">
                          Approved by Dana · Queued for Tue, 10:00 AM
                        </span>
                      </div>
                    </div>

                    <div className="gr-j-handoff-item">
                      <span className="gr-j-check-lime" data-j-check="" aria-hidden="true">
                        <CheckIcon />
                      </span>
                      <div className="gr-j-handoff-text">
                        <span className="gr-j-handoff-title">
                          Instagram · Behind the scenes from our morning shoot
                        </span>
                        <span className="gr-j-handoff-meta gr-j-num">
                          Approved by Dana · Queued for Thu, 2:30 PM
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="gr-j-toast-pill" data-j-toast="">
                  <span className="gr-j-dot gr-j-dot-green" aria-hidden="true" />
                  <span>2 approved drafts synced to Buffer</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: Taupe Band (#eae4dd) */}
        <section id="why" className="gr-j-taupe-band" aria-labelledby="why-heading">
          <div className="gr-j-container gr-j-why-stack">
            {/* Row 1 */}
            <div className="gr-j-why-row">
              <div className="gr-j-why-media" data-j-why-media="">
                <img
                  src="/landing/scene-2.jpg"
                  alt="Painterly wildflower field under a pale blue sky"
                  width={1024}
                  height={1008}
                  className="gr-j-why-painting"
                  data-j-why-img=""
                  loading="lazy"
                  decoding="async"
                />
                <WhyShareLinkCard />
              </div>

              <div className="gr-j-why-copy">
                <h2 id="why-heading" className="gr-j-why-title">
                  Why Greenroom?
                  <span className="gr-j-why-title-sub">Because it’s Effortless</span>
                </h2>
                <p className="gr-j-why-body">
                  Spreadsheets, PDF exports, and scattered Slack threads slow down every client
                  retainer. Greenroom gives you one calm review link that respects every channel’s
                  real character limits before your client ever reads a word.
                </p>
                <ul className="gr-j-why-points">
                  <li>
                    <span className="gr-j-why-bullet" aria-hidden="true" />
                    <span>Clients review and approve in seconds with zero account setup.</span>
                  </li>
                  <li>
                    <span className="gr-j-why-bullet" aria-hidden="true" />
                    <span>Nothing publishes to Buffer until a human clicks approve.</span>
                  </li>
                  <li>
                    <span className="gr-j-why-bullet" aria-hidden="true" />
                    <span>UTF-16 character counts and daily caps checked automatically.</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Row 2 (mirrored) */}
            <div className="gr-j-why-row is-mirrored">
              <div className="gr-j-why-copy">
                <h2 className="gr-j-why-title">
                  Not just for clients
                  <span className="gr-j-why-title-sub">Built for personal too</span>
                </h2>
                <p className="gr-j-why-body">
                  Running your own channels? Switch to personal mode to skip the client gate and
                  send checked, voice-matched drafts straight into your Buffer queue.
                </p>
                <ul className="gr-j-why-points">
                  <li>
                    <span className="gr-j-why-bullet" aria-hidden="true" />
                    <span>Learns your writing voice and content pillars from your Buffer history.</span>
                  </li>
                  <li>
                    <span className="gr-j-why-bullet" aria-hidden="true" />
                    <span>Generate AI first drafts or write from scratch in the same composer.</span>
                  </li>
                  <li>
                    <span className="gr-j-why-bullet" aria-hidden="true" />
                    <span>Keep personal and client accounts cleanly separated.</span>
                  </li>
                </ul>
              </div>

              <div className="gr-j-why-media" data-j-why-media="">
                <img
                  src="/landing/scene-3.jpg"
                  alt="Painterly coral and peach flower garden bathed in warm light"
                  width={1024}
                  height={1008}
                  className="gr-j-why-painting"
                  data-j-why-img=""
                  loading="lazy"
                  decoding="async"
                />
                <WhyAiDraftsCard />
              </div>
            </div>
          </div>
        </section>

        {/* Section 5: Rounded Taupe CTA Panel */}
        <section id="get-started" className="gr-j-cta-section" aria-labelledby="cta-heading">
          <div className="gr-j-container">
            <div className="gr-j-cta-panel" data-j-cta-panel="">
              <h2 id="cta-heading" className="gr-j-cta-title">
                Get started with Greenroom
              </h2>
              <p className="gr-j-cta-sub">
                Draft faster. Send a link. Schedule to Buffer.
              </p>
              <div className="gr-j-cta-row">
                <Link href="/signup" className="gr-j-pill gr-j-pill-lime">
                  Get started
                </Link>
                <form method="post" action="/demo" style={{ display: 'contents' }}>
                  <button type="submit" className="gr-j-pill gr-j-pill-dark">
                    Try the live demo
                  </button>
                </form>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer (no newsletter form) */}
      <footer className="gr-j-footer">
        <div className="gr-j-container">
          <div className="gr-j-footer-top">
            <div className="gr-j-footer-brand">
              <Link href="/" className="gr-j-brand" aria-label="Greenroom home">
                <Logo size={28} />
                <span>Greenroom</span>
              </Link>
              <p className="gr-j-footer-statement">
                Plan the week, draft in your voice, send one client approval link, and land every
                approved post in Buffer.
              </p>
            </div>

            <nav className="gr-j-footer-col" aria-label="Product">
              <p className="gr-j-footer-heading">Product</p>
              <a href="#features" className="gr-j-footer-link">
                Features
              </a>
              <a href="#buffer" className="gr-j-footer-link">
                Buffer Sync
              </a>
              <a href="#why" className="gr-j-footer-link">
                Why Greenroom
              </a>
            </nav>

            <nav className="gr-j-footer-col" aria-label="Get Started">
              <p className="gr-j-footer-heading">Get Started</p>
              <Link href="/signup" className="gr-j-footer-link">
                Sign up
              </Link>
              <form method="post" action="/demo" style={{ display: 'contents' }}>
                <button type="submit" className="gr-j-footer-link">
                  Try the live demo
                </button>
              </form>
              <Link href="/signin" className="gr-j-footer-link">
                Log in
              </Link>
            </nav>
          </div>

          <div className="gr-j-footer-bottom">
            <span className="gr-j-num">© 2026 Greenroom</span>
            <div className="gr-j-footer-meta">
              <span>Reads and writes through the Buffer API</span>
              <span>Free to use</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
