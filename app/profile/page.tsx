'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Logo from '@/components/Logo'
import { readBrand } from '@/lib/client-store'
import type { Brand } from '@/lib/data'
import type { AccountBrief } from '@/lib/seed'

const KEY = 'gr-brief'

/**
 * The profile is the account's own description of itself, and it is the thing every
 * draft is written against — so it has to be editable. A model's reading of an
 * account is a starting guess; the owner's is the truth.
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

    let saved: AccountBrief | null = null
    try {
      const raw = localStorage.getItem(KEY)
      if (raw) saved = JSON.parse(raw) as AccountBrief
    } catch {
      /* fall back to the read brief */
    }
    setBrief(saved ?? b.brief)

    // The cached brand can be older than the fields on this screen — a goal added
    // later would render as an empty input — so the fresh read wins where it has
    // more to say.
    fetch('/api/brand', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((fresh: Brand | null) => {
        if (!fresh?.brief) return
        setBrand(fresh)
        if (!saved) setBrief(fresh.brief)
      })
      .catch(() => {})
  }, [router])

  function patch(p: Partial<AccountBrief>) {
    if (!brief) return
    const next = { ...brief, ...p }
    setBrief(next)
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      /* applies for this visit */
    }
    setSaved(true)
    setTimeout(() => setSaved(false), 1500)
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
        <nav style={{ display: 'flex', gap: 4, marginLeft: 20 }}>
          {[
            { l: 'Week', href: '/week' },
            { l: 'Calendar', href: '/calendar' },
            { l: 'Profile', href: '/profile' },
            { l: 'Settings', href: '/settings' },
          ].map((n) => (
            <a
              key={n.href}
              href={n.href}
              style={{
                fontSize: 12.5,
                fontWeight: 600,
                padding: '6px 12px',
                borderRadius: 100,
                color: n.href === '/profile' ? 'var(--accent-ink)' : 'var(--ink-muted)',
                background: n.href === '/profile' ? 'var(--accent)' : 'transparent',
              }}
            >
              {n.l}
            </a>
          ))}
        </nav>
        <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--ink-subtle)' }}>
          {saved ? 'Saved' : 'Changes save as you edit'}
        </span>
      </header>

      <div style={{ flex: 1, padding: '26px 28px 40px', overflowY: 'auto' }}>
        <div style={{ maxWidth: 760, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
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
              }}
            >
              {(brand?.orgName ?? '—')
                .split(/\s+/)
                .slice(0, 2)
                .map((w) => w[0]?.toUpperCase() ?? '')
                .join('')}
            </div>
            <div>
              <h1 style={{ fontSize: 26, fontWeight: 600, letterSpacing: '-0.03em' }}>{brand?.orgName ?? '—'}</h1>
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
              <Field label="What this account is" hint="A noun phrase — “a small travel agency”.">
                <input value={brief.kind} onChange={(e) => patch({ kind: e.target.value })} style={field} />
              </Field>

              <Field label="Who it is for" hint="Specific enough that you could argue with it.">
                <textarea
                  value={brief.audience}
                  onChange={(e) => patch({ audience: e.target.value })}
                  rows={2}
                  style={{ ...field, resize: 'vertical', lineHeight: 1.5 }}
                />
              </Field>

              <Field label="What it is for" hint="The goal. This goes into every draft.">
                <input value={brief.goal} onChange={(e) => patch({ goal: e.target.value })} style={field} />
              </Field>

              <Field label="In one sentence" hint="How the owner would describe it to a friend.">
                <input value={brief.summary} onChange={(e) => patch({ summary: e.target.value })} style={field} />
              </Field>

              <Field label="What it is about" hint="Comma separated. Each one becomes a week's subject rotation.">
                <input
                  value={brief.subjects.join(', ')}
                  onChange={(e) =>
                    patch({ subjects: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })
                  }
                  style={field}
                />
              </Field>

              <Field label="What it never does" hint="Comma separated. The negative space that makes it recognisable.">
                <input
                  value={brief.avoids.join(', ')}
                  onChange={(e) =>
                    patch({ avoids: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })
                  }
                  style={field}
                />
              </Field>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <a className="btn-ghost" href="/voice">
                  See the full declaration
                </a>
                <a className="btn-ghost" href="/settings">
                  Edit the posting schedule
                </a>
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  )
}

function Field({ label, hint, children }: { label: string; hint: string; children: React.ReactNode }) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--ink-subtle)' }}>
        {label}
      </span>
      {children}
      <span style={{ fontSize: 11.5, color: 'var(--ink-subtle)', lineHeight: 1.45 }}>{hint}</span>
    </label>
  )
}

const field: React.CSSProperties = {
  width: '100%',
  background: 'var(--surface)',
  border: '1px solid var(--line)',
  borderRadius: 9,
  padding: '10px 12px',
  fontSize: 14,
  color: 'var(--ink)',
  outline: 'none',
  fontFamily: 'inherit',
}
