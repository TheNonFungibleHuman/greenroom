import '@/app/preweek.css'
import type { Metadata } from 'next'
import Logo from '@/components/Logo'
import ResetSetup from '@/components/ResetSetup'
import { getSession } from '@/lib/session'

export const metadata: Metadata = { title: 'Account type · Greenroom' }
export const dynamic = 'force-dynamic'

export default async function Who({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams
  const session = await getSession()
  const demo = session.mode === 'demo'

  return (
    <main className="gr-preweek gr-pw-shell">
      <ResetSetup />

      <header className="gr-pw-head">
        <a href="/" style={{ display: 'inline-flex', alignItems: 'center' }}>
          <Logo withWordmark size={26} wordmarkSize={19} />
        </a>
        <div className="gr-pw-head-right">
          {demo && (
            <span className="gr-chip" data-tone="wait">
              Sample data
            </span>
          )}
        </div>
      </header>

      <div className="gr-pw-center">
        <section
          className="gr-panel"
          style={{
            width: 'min(100%, 640px)',
            minWidth: 0,
            padding: 'clamp(24px, 4vw, 38px)',
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h1
              style={{
                fontSize: 'clamp(28px, 4vw, 36px)',
                fontWeight: 600,
                letterSpacing: '-0.03em',
                lineHeight: 1.1,
                color: '#080808',
              }}
            >
              Who is this account for?
            </h1>
            <p style={{ fontSize: 15, lineHeight: 1.6, color: '#555555' }}>
              This decides where the work goes when it is ready — and it changes what Greenroom
              asks you along the way. You can change it later.
            </p>
          </div>

          {error && (
            <div role="alert" className="gr-pw-notice gr-pw-notice-stop">
              <span className="lamp lamp-stop" aria-hidden="true" style={{ marginTop: 6 }} />
              <span>
                Buffer returned “{error}”. Nothing was connected. Try again when you are ready.
              </span>
            </div>
          )}

          <div className="gr-pw-choices">
            {(
              [
                {
                  as: 'personal',
                  warm: false,
                  title: 'Just me',
                  blurb:
                    'You approve the week yourself and it drops straight into your Buffer queue. No link, no waiting.',
                },
                {
                  as: 'client',
                  warm: true,
                  title: 'A client',
                  blurb:
                    'Send one link. They read the whole month, comment, and approve — no Buffer account needed.',
                },
              ] as const
            ).map((option) => (
              // A form, not a link. Choosing here writes to the session, and a GET that
              // writes can be fired by a prefetch or a stray URL.
              <form key={option.as} method="post" action="/api/begin" style={{ display: 'contents' }}>
                <input type="hidden" name="as" value={option.as} />
                <button
                  type="submit"
                  className="gr-pw-choice"
                  data-warm={option.warm ? 'true' : undefined}
                >
                  <span
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 9,
                      fontSize: 16.5,
                      fontWeight: 600,
                      letterSpacing: '-0.015em',
                    }}
                  >
                    <span className="gr-pw-choice-dot" aria-hidden="true" />
                    {option.title}
                  </span>
                  <span style={{ fontSize: 14, lineHeight: 1.55, color: '#595959' }}>
                    {option.blurb}
                  </span>
                  <span className="gr-pw-choice-cta">
                    Continue <span aria-hidden="true">→</span>
                  </span>
                </button>
              </form>
            ))}
          </div>

          <p style={{ fontSize: 13, lineHeight: 1.6, color: '#555555' }}>
            In client mode the link is the only thing they get. Your Buffer connection stays yours.
          </p>
        </section>
      </div>
    </main>
  )
}
