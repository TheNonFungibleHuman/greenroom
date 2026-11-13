import Logo from '@/components/Logo'
import ThemeSwitcher from '@/components/ThemeSwitcher'

export default function Start() {
  return (
    <main
      style={{
        minHeight: '100svh',
        display: 'flex',
        flexDirection: 'column',
        padding: '28px 36px',
        position: 'relative',
      }}
    >
      <header style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <ThemeSwitcher />
      </header>

      <div style={{ flex: 1, display: 'grid', placeItems: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 30 }}>
          <Logo size={52} />

          <div style={{ display: 'flex', gap: 12 }}>
            <a className="btn" href="/api/auth/start">
              Connect Buffer
            </a>
            <a className="btn-ghost" href="/demo">
              See the demo
            </a>
          </div>

          <p
            style={{
              fontSize: 12.5,
              color: 'var(--ink-subtle)',
              maxWidth: '46ch',
              textAlign: 'center',
              lineHeight: 1.6,
            }}
          >
            The demo runs on sample data with no Buffer account. Connecting uses Buffer OAuth —
            Greenroom never sees your password.
          </p>
        </div>
      </div>
    </main>
  )
}
