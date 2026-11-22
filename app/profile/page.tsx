'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Rail from '@/components/Rail'
import BrandBriefEditor from '@/components/BrandBriefEditor'
import ScheduleEditor from '@/components/ScheduleEditor'
import NotifySettings from '@/components/NotifySettings'
import OwnerNameField from '@/components/OwnerNameField'
import AccountTypeSwitch from '@/components/AccountTypeSwitch'
import TourButton from '@/components/TourButton'
import { clearBrand, ensureBrand, readBrand } from '@/lib/client-store'
import { applySchedule, readSchedule, saveSchedule as persistSchedule, type ScheduleOverride } from '@/lib/schedule'
import type { Brand } from '@/lib/data'
import type { AccountBrief } from '@/lib/seed'

const BRIEF_KEY = 'gr-brief'

/**
 * Everything a person can change, on one page.
 *
 * This used to be two screens — Profile and Settings — with a top nav on both, while
 * the week and calendar used the left rail. Moving between them changed the shape of
 * the app, which is what made it feel assembled rather than designed. One page, one
 * shell, two tabs: the account it manages, and who you are.
 */
export default function Profile() {
  const router = useRouter()
  const [brand, setBrand] = useState<Brand | null>(null)
  const [brief, setBrief] = useState<AccountBrief | null>(null)
  const [overrides, setOverrides] = useState<ScheduleOverride>({})
  const [tab, setTab] = useState<'account' | 'profile'>('account')
  const [railOpen, setRailOpen] = useState(true)
  const [saved, setSaved] = useState(false)
  const [confirmOut, setConfirmOut] = useState(false)

  useEffect(() => {
    const applyBrief = (brand: Brand, stored: AccountBrief | null) => {
      setBrand(brand)
      setBrief(stored ?? brand.brief)
      setOverrides(readSchedule())
    }

    const readStoredBrief = (): AccountBrief | null => {
      try {
        const raw = localStorage.getItem(BRIEF_KEY)
        return raw ? (JSON.parse(raw) as AccountBrief) : null
      } catch {
        return null
      }
    }

    const b = readBrand()
    if (!b) {
      // No cache in this tab: ask the server before assuming this account is new.
      ensureBrand().then((fresh) => {
        if (!fresh) {
          router.replace('/reading')
          return
        }
        applyBrief(fresh, readStoredBrief())
      })
      return
    }

    const stored = readStoredBrief()
    applyBrief(b, stored)

    // The cached brand can predate a field, so a fresh read fills the gaps.
    fetch('/api/brand', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((fresh: Brand | null) => {
        if (!fresh?.brief) return
        setBrand(fresh)
        if (!stored) setBrief(fresh.brief)
      })
      .catch(() => {})
  }, [router])

  function flash() {
    setSaved(true)
    setTimeout(() => setSaved(false), 1400)
  }

  function saveBrief(next: AccountBrief) {
    setBrief(next)
    try {
      localStorage.setItem(BRIEF_KEY, JSON.stringify(next))
    } catch {
      /* applies for this visit */
    }
    flash()
  }

  function saveSchedule(next: ScheduleOverride) {
    setOverrides(next)
    // The imported helper used to share this name, so this called itself and blew the
    // stack — every schedule edit on this page was silently lost.
    persistSchedule(next)
    flash()
  }

  /** End the session. The account, the connected-before record and the local setup stay. */
  async function signOut() {
    // POST, because ending a session changes state — a prefetch of a GET must not do it.
    try {
      await fetch('/api/auth/signout', { method: 'POST' })
    } catch {
      /* still navigate: the session cookie is the thing that matters */
    }
    window.location.href = '/'
  }

  /** The destructive one. Only this makes the account new again. */
  async function deleteAccount() {
    try {
      for (const k of Object.keys(localStorage)) {
        if (k.startsWith('gr-')) localStorage.removeItem(k)
      }
      for (const k of Object.keys(sessionStorage)) {
        if (k.startsWith('gr-')) sessionStorage.removeItem(k)
      }
    } catch {
      /* storage may be blocked; the server side still clears */
    }
    clearBrand()
    try {
      const res = await fetch('/api/auth/delete', { method: 'POST' })
      const body = await res.json()
      window.location.href = body?.redirect ?? '/'
    } catch {
      window.location.href = '/'
    }
  }
  const isClient = brand?.accountType === 'client'
  const effective = brand ? applySchedule(brand.channels, overrides) : []

  return (
    <main
      style={{
        height: '100svh',
        display: 'grid',
        gridTemplateColumns: `${railOpen ? 236 : 64}px minmax(0, 1fr)`,
        transition: 'grid-template-columns 220ms ease',
        overflow: 'hidden',
      }}
    >
      <Rail brand={brand} collapsed={!railOpen} onToggle={() => setRailOpen((o) => !o)} />

      <section style={{ overflowY: 'auto', minWidth: 0 }}>
        <div style={{ maxWidth: 780, margin: '0 auto', padding: '34px 32px 64px' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
            <h1 style={{ fontSize: 26, fontWeight: 600, letterSpacing: '-0.03em' }}>
              {brand?.orgName ?? '—'}
            </h1>
            <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--ink-subtle)' }}>
              {saved ? 'Saved' : ''}
            </span>
          </div>
          <p style={{ fontSize: 13.5, color: 'var(--ink-muted)', marginTop: 6, lineHeight: 1.55 }}>
            {isClient ? 'Managed account' : 'Your own account'} · {brand?.channels.length ?? 0} channels
          </p>

          <div style={{ display: 'flex', gap: 6, marginTop: 22, marginBottom: 26 }}>
            {(
              [
                ['account', isClient ? 'Managed account' : 'Account'],
                ['profile', 'Profile'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                aria-selected={tab === key}
                style={{
                  padding: '8px 15px',
                  borderRadius: 100,
                  fontSize: 12.5,
                  fontWeight: 600,
                  border: '1px solid ' + (tab === key ? 'transparent' : 'var(--line)'),
                  background: tab === key ? 'var(--accent)' : 'transparent',
                  color: tab === key ? 'var(--accent-ink)' : 'var(--ink-muted)',
                }}
              >
                {label}
              </button>
            ))}
          </div>

          {!brief && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }} aria-hidden>
              {[0, 1, 2].map((i) => (
                <div key={i} className="skeleton" style={{ height: 78, borderRadius: 12 }} />
              ))}
            </div>
          )}

          {brief && tab === 'account' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 30 }}>
              <section style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <BrandBriefEditor brief={brief} onChange={saveBrief} editing />
              </section>

              <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <h2 style={h2}>When it posts</h2>
                <p style={{ fontSize: 12.5, color: 'var(--ink-subtle)', lineHeight: 1.55 }}>
                  Pause a day and it contributes nothing. Add a time and the week can fill it.
                </p>
                {brand && (
                  <ScheduleEditor channels={effective} overrides={overrides} onChange={saveSchedule} compact />
                )}
              </section>

              {/* Settings, not account destruction — so it lives with the other
                  settings rather than behind the sign-out tab. */}
              {brand && <AccountTypeSwitch accountType={brand.accountType} />}
              <OwnerNameField />
              <TourButton />
              <NotifySettings />
            </div>
          )}

          {brief && tab === 'profile' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div className="card" style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 600 }}>{brand?.orgName}</div>
                  <div style={{ fontSize: 12, color: 'var(--ink-subtle)', marginTop: 2 }}>
                    {isClient ? 'Client account' : 'Your own account'} · {brand?.channels.length ?? 0} channels
                  </div>
                </div>

                <div style={{ height: 1, background: 'var(--line)' }} />

                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 600 }}>Sign out</div>
                    <div style={{ fontSize: 12, color: 'var(--ink-subtle)', marginTop: 2 }}>
                      Ends this session. Your account, its setup and your Buffer drafts stay exactly
                      where they are.
                    </div>
                  </div>
                  <button className="btn-ghost" onClick={signOut} style={small}>
                    Sign out
                  </button>
                </div>

                <div style={{ height: 1, background: 'var(--line)' }} />

                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 600 }}>Delete account</div>
                    <div style={{ fontSize: 12, color: 'var(--ink-subtle)', marginTop: 2 }}>
                      {confirmOut
                        ? 'Removes the account and its setup from Greenroom. Your drafts and posts stay in Buffer.'
                        : 'Makes this account new again. Your drafts and posts stay in Buffer.'}
                    </div>
                  </div>
                  {confirmOut ? (
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button className="btn-ghost" onClick={() => setConfirmOut(false)} style={small}>
                        Keep
                      </button>
                      <button className="btn" onClick={deleteAccount} style={small}>
                        Delete
                      </button>
                    </div>
                  ) : (
                    <button className="btn-ghost" onClick={() => setConfirmOut(true)} style={small}>
                      Delete account
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  )
}

const h2: React.CSSProperties = { fontSize: 18, fontWeight: 600, letterSpacing: '-0.02em' }
const small: React.CSSProperties = { fontSize: 12.5, padding: '7px 14px' }
