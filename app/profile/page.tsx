'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Logo from '@/components/Logo'
import WorkspaceNav from '@/components/WorkspaceNav'
import BrandBriefEditor from '@/components/BrandBriefEditor'
import { readBrand } from '@/lib/client-store'
import type { Brand } from '@/lib/data'
import type { AccountBrief } from '@/lib/seed'

const KEY = 'gr-brief'

/**
 * The account, in the workspace.
 *
 * This is the hub for what the account *is*: its description, and the doors to the
 * things that follow from it — the declaration (voice) and the mix (pillars). The
 * fields themselves are the same editor the first-run review uses, so the two can
 * never disagree about what a field is called or which fields exist.
 */
export default function Profile() {
  const router = useRouter()
  const [brand, setBrand] = useState<Brand | null>(null)
  const [brief, setBrief] = useState<AccountBrief | null>(null)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    const b = readBrand()
    if (!b) {
      router.replace('/reading')
      return
    }
    setBrand(b)

    let stored: AccountBrief | null = null
    try {
      const raw = localStorage.getItem(KEY)
      if (raw) stored = JSON.parse(raw) as AccountBrief
    } catch {
      /* fall back to what was read */
    }
    setBrief(stored ?? b.brief)

    // The cached brand can predate a field, so the fresh read fills gaps.
    fetch('/api/brand', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((fresh: Brand | null) => {
        if (!fresh?.brief) return
        setBrand(fresh)
        if (!stored) setBrief(fresh.brief)
      })
      .catch(() => {})
  }, [router])

  function save(next: AccountBrief) {
    setBrief(next)
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      /* applies for this visit */
    }
    setSaved(true)
    setTimeout(() => setSaved(false), 1400)
  }

  return (
    <main style={{ minHeight: '100svh', display: 'flex', flexDirection: 'column' }}>
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          padding: '18px 28px',
          borderBottom: '1px solid var(--line)',
        }}
      >
        <Logo withWordmark size={24} wordmarkSize={19} />
        <WorkspaceNav />
        <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--ink-subtle)' }}>
          {saved ? 'Saved' : ''}
        </span>
      </header>

      <div style={{ flex: 1, padding: '26px 28px 48px', overflowY: 'auto' }}>
        <div style={{ maxWidth: 760, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 26 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: 14,
                background: 'var(--surface-2)',
                display: 'grid',
                placeItems: 'center',
                fontSize: 17,
                fontWeight: 700,
                color: 'var(--ink-muted)',
                flex: '0 0 auto',
              }}
            >
              {(brand?.orgName ?? '—')
                .split(/\s+/)
                .slice(0, 2)
                .map((w) => w[0]?.toUpperCase() ?? '')
                .join('')}
            </div>
            <div>
              <h1 style={{ fontSize: 26, fontWeight: 600, letterSpacing: '-0.03em' }}>
                {brand?.orgName ?? '—'}
              </h1>
              <div style={{ fontSize: 12.5, color: 'var(--ink-subtle)', marginTop: 2 }}>
                {brand?.accountType === 'client' ? 'Client account' : 'Your own account'} ·{' '}
                {brand?.channels.length ?? 0} channels
              </div>
            </div>
          </div>

          {!brief && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }} aria-hidden>
              {[0, 1, 2].map((i) => (
                <div key={i} className="skeleton" style={{ height: 78, borderRadius: 12 }} />
              ))}
            </div>
          )}

          {brief && (
            <>
              <section style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <h2 style={{ fontSize: 19, fontWeight: 600, letterSpacing: '-0.02em' }}>The account</h2>
                <BrandBriefEditor brief={brief} onChange={save} editing />
              </section>

              <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <h2 style={{ fontSize: 19, fontWeight: 600, letterSpacing: '-0.02em' }}>Follows from this</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <LinkRow
                    href="/voice"
                    title="The voice declaration"
                    detail="How it sounds, who it is not, the words it uses and avoids."
                  />
                  <LinkRow
                    href="/pillars"
                    title="The content mix"
                    detail="Which jobs the posts do, and how often."
                  />
                  <LinkRow
                    href="/settings"
                    title="The posting schedule"
                    detail="The slots the week is planned against."
                  />
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </main>
  )
}

function LinkRow({ href, title, detail }: { href: string; title: string; detail: string }) {
  return (
    <a
      href={href}
      className="post-row"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        background: 'var(--surface)',
        borderRadius: 12,
        padding: '14px 16px',
        color: 'var(--ink)',
      }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13.5, fontWeight: 600 }}>{title}</div>
        <div style={{ fontSize: 12, color: 'var(--ink-subtle)', marginTop: 2 }}>{detail}</div>
      </div>
      <span style={{ color: 'var(--ink-subtle)', fontSize: 15 }}>›</span>
    </a>
  )
}
