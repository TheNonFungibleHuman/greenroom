import type { Metadata } from 'next'
import Logo from '@/components/Logo'
import ThemeSwitcher from '@/components/ThemeSwitcher'
import ResetSetup from '@/components/ResetSetup'
import { getSession } from '@/lib/session'

export const metadata: Metadata = { title: 'Account type · Greenroom' }
export const dynamic = 'force-dynamic'

export default async function Who({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams
  const session = await getSession()
  const demo = session.mode === 'demo'

  return (
    <main className="gr-who-shell">
      <style>{`
        .gr-who-shell {
          min-height: 100svh;
          display: flex;
          flex-direction: column;
          gap: clamp(18px, 3vw, 28px);
          padding: clamp(14px, 3.4vw, 30px) clamp(14px, 4vw, 40px);
        }
        .gr-who-head {
          display: flex;
          align-items: center;
          gap: 12px;
          row-gap: 10px;
          flex-wrap: wrap;
          min-width: 0;
        }
        .gr-who-head-right {
          margin-left: auto;
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
        }
        .gr-who-center {
          flex: 1;
          display: grid;
          place-items: center;
          padding: clamp(8px, 3vw, 24px) 0;
          min-width: 0;
        }
        .gr-who-choices {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }
        .gr-auth-choice {
          width: 100%;
          display: flex;
          flex-direction: column;
          gap: 8px;
          padding: 18px 20px;
          border: 0;
          border-radius: var(--gr-r-card);
          background: var(--gr-lift-2);
          box-shadow: inset 0 0 0 1px var(--line);
          color: var(--ink);
          text-align: left;
          font: inherit;
          cursor: pointer;
          transition:
            background-color 150ms var(--gr-ease),
            box-shadow 150ms var(--gr-ease),
            transform 150ms var(--gr-ease);
        }
        .gr-auth-choice:hover,
        .gr-auth-choice:focus-visible {
          background: var(--gr-lift-3);
          box-shadow: inset 0 0 0 1px var(--line-2);
          transform: translateY(-1px);
        }
        .gr-auth-choice:active {
          transform: translateY(0);
        }
        .gr-auth-choice-dot {
          width: 9px;
          height: 9px;
          border-radius: var(--gr-r-pill);
          background: var(--ink-subtle);
          flex: 0 0 auto;
          transition:
            background-color 150ms var(--gr-ease),
            box-shadow 150ms var(--gr-ease);
        }
        .gr-auth-choice[data-warm='true'] .gr-auth-choice-dot,
        .gr-auth-choice:hover .gr-auth-choice-dot,
        .gr-auth-choice:focus-visible .gr-auth-choice-dot {
          background: var(--lamp-wait);
          box-shadow: 0 0 0 3px color-mix(in srgb, var(--lamp-wait) 22%, transparent);
        }
        @media (max-width: 600px) {
          .gr-who-choices {
            grid-template-columns: 1fr;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .gr-auth-choice:hover,
          .gr-auth-choice:focus-visible {
            transform: none;
          }
        }
      `}</style>

      <ResetSetup />

      <header className="gr-who-head">
        <a href="/" style={{ display: 'inline-flex', alignItems: 'center' }}>
          <Logo withWordmark size={24} wordmarkSize={18} />
        </a>
        <div className="gr-who-head-right">
          {demo && (
            <span className="gr-chip" data-tone="wait">
              Sample data
            </span>
          )}
          <ThemeSwitcher compact />
        </div>
      </header>

      <div className="gr-who-center">
        <section
          className="gr-panel"
          style={{
            width: 'min(100%, 640px)',
            minWidth: 0,
            padding: 'clamp(22px, 4vw, 34px)',
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h1
              style={{
                fontSize: 'clamp(26px, 4vw, 34px)',
                fontWeight: 600,
                letterSpacing: '-0.025em',
                lineHeight: 1.12,
              }}
            >
              Who is this account for?
            </h1>
            <p style={{ fontSize: 14.5, lineHeight: 1.6, color: 'var(--ink-muted)' }}>
              This decides where the work goes when it is ready — and it changes what Greenroom
              asks you along the way. You can change it later.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 10,
                fontSize: 13.5,
                lineHeight: 1.55,
                color: 'var(--ink)',
                background: 'color-mix(in srgb, var(--stop) 12%, var(--surface))',
                boxShadow: 'inset 0 0 0 1px color-mix(in srgb, var(--stop) 35%, var(--line))',
                borderRadius: 'var(--gr-r-card)',
                padding: '12px 14px',
              }}
            >
              <span className="lamp lamp-stop" aria-hidden="true" style={{ marginTop: 6 }} />
              <span>
                Buffer returned “{error}”. Nothing was connected. Try again when you are ready.
              </span>
            </div>
          )}

          <div className="gr-who-choices">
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
                  className="gr-auth-choice"
                  data-warm={option.warm ? 'true' : undefined}
                >
                  <span
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 9,
                      fontSize: 16,
                      fontWeight: 600,
                      letterSpacing: '-0.015em',
                    }}
                  >
                    <span className="gr-auth-choice-dot" aria-hidden="true" />
                    {option.title}
                  </span>
                  <span style={{ fontSize: 13.5, lineHeight: 1.55, color: 'var(--ink-muted)' }}>
                    {option.blurb}
                  </span>
                  <span
                    style={{
                      marginTop: 6,
                      fontSize: 13,
                      fontWeight: 600,
                      color: 'var(--gr-accent-text)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    Continue <span aria-hidden="true">→</span>
                  </span>
                </button>
              </form>
            ))}
          </div>

          <p style={{ fontSize: 12.5, lineHeight: 1.6, color: 'var(--ink-subtle)' }}>
            In client mode the link is the only thing they get. Your Buffer connection stays yours.
          </p>
        </section>
      </div>
    </main>
  )
}
