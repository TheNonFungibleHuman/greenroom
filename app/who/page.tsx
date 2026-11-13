import Link from 'next/link'
import Logo from '@/components/Logo'
import ThemeSwitcher from '@/components/ThemeSwitcher'
import ResetSetup from '@/components/ResetSetup'
import { getSession } from '@/lib/session'

export const dynamic = 'force-dynamic'

export default async function Who({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams
  const session = await getSession()
  const demo = session.mode === 'demo'

  return (
    <main
      style={{
        minHeight: '100svh',
        display: 'flex',
        flexDirection: 'column',
        padding: '28px 36px',
      }}
    >
      <ResetSetup />
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Logo withWordmark size={24} wordmarkSize={19} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          {demo && (
            <span
              style={{
                fontSize: 11.5,
                fontWeight: 600,
                color: 'var(--accent)',
                border: '1px solid var(--accent)',
                borderRadius: 100,
                padding: '3px 10px',
              }}
            >
              Sample data
            </span>
          )}
          <ThemeSwitcher />
        </div>
      </header>

      <div style={{ flex: 1, display: 'grid', placeItems: 'center' }}>
        <div style={{ width: 760, display: 'flex', flexDirection: 'column', gap: 22 }}>
          <h1
            style={{
              fontSize: 'clamp(30px, 3.4vw, 38px)',
              fontWeight: 600,
              letterSpacing: '-0.035em',
              lineHeight: 1.1,
            }}
          >
            Who is this account for?
          </h1>
          <p style={{ fontSize: 15, lineHeight: 1.55, color: 'var(--ink-muted)' }}>
            This decides where the work goes when it is ready — and it changes what Greenroom
            asks you along the way. You can change it later.
          </p>

          {error && (
            <p
              style={{
                fontSize: 13,
                color: 'var(--stop)',
                background: 'var(--surface)',
                borderRadius: 12,
                padding: '12px 14px',
              }}
            >
              Buffer returned “{error}”. Nothing was connected. Try again when you are ready.
            </p>
          )}

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 14,
              marginTop: 6,
            }}
          >
            <Link
              href="/api/begin?as=personal"
              className="card"
              style={{
                padding: 22,
                display: 'flex',
                flexDirection: 'column',
                gap: 9,
                border: '1px solid transparent',
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 9, fontSize: 17, fontWeight: 600, letterSpacing: '-0.015em' }}>
                <span className="lamp lamp-idle" />
                Just me
              </span>
              <span style={{ fontSize: 13.5, lineHeight: 1.5, color: 'var(--ink-muted)' }}>
                You approve the week yourself and it drops straight into your Buffer queue. No
                link, no waiting.
              </span>
              <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--accent)', marginTop: 6 }}>
                Continue
              </span>
            </Link>

            <Link
              href="/api/begin?as=client"
              className="card"
              style={{
                padding: 22,
                display: 'flex',
                flexDirection: 'column',
                gap: 9,
                border: '1px solid transparent',
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 9, fontSize: 17, fontWeight: 600, letterSpacing: '-0.015em' }}>
                <span className="lamp lamp-wait" />
                A client
              </span>
              <span style={{ fontSize: 13.5, lineHeight: 1.5, color: 'var(--ink-muted)' }}>
                Send one link. They read the whole month, comment, and approve — no Buffer
                account needed.
              </span>
              <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--accent)', marginTop: 6 }}>
                Continue
              </span>
            </Link>
          </div>

          <p style={{ fontSize: 12.5, color: 'var(--ink-subtle)' }}>
            In client mode the link is the only thing they get. Your Buffer connection stays
            yours.
          </p>
        </div>
      </div>
    </main>
  )
}
