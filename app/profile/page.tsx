'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Rail, { RAIL_COLLAPSED_KEY, readRailCollapsed } from '@/components/Rail'
import PlatformIcon from '@/components/PlatformIcon'
import BrandBriefEditor from '@/components/BrandBriefEditor'
import ScheduleEditor from '@/components/ScheduleEditor'
import NotifySettings from '@/components/NotifySettings'
import OwnerNameField from '@/components/OwnerNameField'
import ReviewLinkEditor from '@/components/ReviewLinkEditor'
import PillarsEditor from '@/components/PillarsEditor'
import TourButton from '@/components/TourButton'
import { platform } from '@/lib/platforms'
import { clearBrand, ensureBrand, readBrand, saveBrand } from '@/lib/client-store'
import { applySchedule, readSchedule, saveSchedule as persistSchedule, type ScheduleOverride } from '@/lib/schedule'
import type { Brand } from '@/lib/data'
import type { AccountBrief } from '@/lib/seed'

const BRIEF_KEY = 'gr-brief'

function writeRailCollapsed(collapsed: boolean) {
  try {
    localStorage.setItem(RAIL_COLLAPSED_KEY, collapsed ? '1' : '0')
  } catch {
    /* applies for this visit */
  }
}

type ProfileTab = 'account' | 'profile'

/**
 * Everything a person can change, on one page.
 *
 * This used to be two screens — Profile and Settings — with a top nav on both, while
 * the week and calendar used the left rail. Moving between them changed the shape of
 * the app, which is what made it feel assembled rather than designed. One page, one
 * shell, two accessible tabs: the account it manages, and who you are.
 */
export default function Profile() {
  const router = useRouter()
  const [brand, setBrand] = useState<Brand | null>(null)
  const [brief, setBrief] = useState<AccountBrief | null>(null)
  const [overrides, setOverrides] = useState<ScheduleOverride>({})
  const [tab, setTab] = useState<ProfileTab>('account')
  const [railCollapsed, setRailCollapsed] = useState(true)
  const [railReady, setRailReady] = useState(false)
  const [saved, setSaved] = useState(false)
  const [confirmOut, setConfirmOut] = useState(false)
  const [busyAuth, setBusyAuth] = useState<'signout' | 'delete' | null>(null)

  const accountTabRef = useRef<HTMLButtonElement>(null)
  const profileTabRef = useRef<HTMLButtonElement>(null)
  const savedTimerRef = useRef<number | null>(null)

  useEffect(() => {
    let cancelled = false

    const applyBrief = (b: Brand, stored: AccountBrief | null) => {
      if (cancelled) return
      setBrand(b)
      setBrief(stored ?? b.brief)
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
        if (cancelled) return
        if (!fresh) {
          router.replace('/reading')
          return
        }
        applyBrief(fresh, readStoredBrief())
      })
      return () => {
        cancelled = true
      }
    }

    const stored = readStoredBrief()
    applyBrief(b, stored)

    // The cached brand can predate a field, so a fresh read fills the gaps.
    fetch('/api/brand', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((fresh: Brand | null) => {
        if (cancelled || !fresh?.brief) return
        setBrand(fresh)
        if (!stored) setBrief(fresh.brief)
      })
      .catch(() => {})

    return () => {
      cancelled = true
    }
  }, [router])

  useEffect(() => {
    setRailCollapsed(readRailCollapsed())
    const raf = window.requestAnimationFrame(() => setRailReady(true))
    return () => {
      window.cancelAnimationFrame(raf)
      if (savedTimerRef.current) window.clearTimeout(savedTimerRef.current)
    }
  }, [])

  function toggleRail() {
    setRailCollapsed((prev) => {
      const next = !prev
      writeRailCollapsed(next)
      return next
    })
  }

  function flash() {
    setSaved(true)
    if (savedTimerRef.current) window.clearTimeout(savedTimerRef.current)
    savedTimerRef.current = window.setTimeout(() => setSaved(false), 1400)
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
    persistSchedule(next)
    flash()
  }

  /** End the session. The account, the connected-before record and the local setup stay. */
  async function signOut() {
    if (busyAuth) return
    setBusyAuth('signout')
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
    if (busyAuth) return
    setBusyAuth('delete')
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
      const body = (await res.json().catch(() => null)) as { redirect?: string } | null
      window.location.href = body?.redirect ?? '/'
    } catch {
      window.location.href = '/'
    }
  }

  function onTabKeyDown(e: React.KeyboardEvent<HTMLButtonElement>) {
    const order: ProfileTab[] = ['account', 'profile']
    const idx = order.indexOf(tab)
    let next: ProfileTab | null = null
    if (e.key === 'ArrowRight') next = order[(idx + 1) % order.length]
    else if (e.key === 'ArrowLeft') next = order[(idx - 1 + order.length) % order.length]
    else if (e.key === 'Home') next = order[0]
    else if (e.key === 'End') next = order[order.length - 1]
    if (!next) return
    e.preventDefault()
    setTab(next)
    const ref = next === 'account' ? accountTabRef : profileTabRef
    ref.current?.focus()
  }

  const isClient = brand?.accountType === 'client'
  const effective = brand ? applySchedule(brand.channels, overrides) : []

  return (
    <main
      className="gr-profile-shell"
      style={{
        height: '100svh',
        display: 'grid',
        gridTemplateColumns: `${railCollapsed ? 64 : 236}px minmax(0, 1fr)`,
        transition: railReady ? 'grid-template-columns 220ms var(--ease-emil-out, var(--gr-ease))' : undefined,
        overflow: 'hidden',
      }}
    >
      <Rail brand={brand} collapsed={railCollapsed} onToggle={toggleRail} />

      <section style={{ overflowY: 'auto', overflowX: 'hidden', minWidth: 0 }}>
        <div
          style={{
            width: 'min(100%, 780px)',
            margin: '0 auto',
            padding: 'clamp(20px, 3vw, 34px) clamp(14px, 3.2vw, 32px) 64px',
            minWidth: 0,
          }}
        >
          <header style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', minWidth: 0 }}>
            <div style={{ flex: '1 1 200px', minWidth: 0 }}>
              <h1
                style={{
                  fontSize: 'var(--gr-fs-l)',
                  fontWeight: 500,
                  letterSpacing: '-0.022em',
                  lineHeight: 1.25,
                }}
              >
                {brand?.orgName ?? '—'}
              </h1>
              <p
                style={{
                  fontSize: 'var(--gr-fs-s)',
                  color: 'var(--ink-muted)',
                  marginTop: 4,
                  lineHeight: 1.45,
                }}
              >
                {isClient ? 'Managed account' : 'Your own account'} · {brand?.channels.length ?? 0}{' '}
                {(brand?.channels.length ?? 0) === 1 ? 'channel' : 'channels'}
              </p>
            </div>
            {saved && (
              <span className="gr-chip" data-tone="ok" role="status">
                Saved
              </span>
            )}
          </header>

          <div
            role="tablist"
            aria-label="Account sections"
            className="gr-seg gr-profile-tabs"
            style={{ marginTop: 20, marginBottom: 24 }}
          >
            <button
              ref={accountTabRef}
              type="button"
              role="tab"
              id="tab-account"
              aria-selected={tab === 'account'}
              tabIndex={tab === 'account' ? 0 : -1}
              onClick={() => setTab('account')}
              onKeyDown={onTabKeyDown}
              className="gr-profile-tab"
            >
              {isClient ? 'Managed account' : 'Account'}
            </button>
            <button
              ref={profileTabRef}
              type="button"
              role="tab"
              id="tab-profile"
              aria-selected={tab === 'profile'}
              tabIndex={tab === 'profile' ? 0 : -1}
              onClick={() => setTab('profile')}
              onKeyDown={onTabKeyDown}
              className="gr-profile-tab"
            >
              Profile
            </button>
          </div>

          {!brief && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} aria-hidden>
              {[0, 1, 2].map((i) => (
                <div key={i} className="skeleton" style={{ height: 84, borderRadius: 'var(--gr-r-card)' }} />
              ))}
            </div>
          )}

          {brief && (
            <>
              <div
                role="tabpanel"
                id="panel-account"
                aria-labelledby="tab-account"
                hidden={tab !== 'account'}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 24, minWidth: 0 }}>
                  {isClient && brand?.mode === 'real' && brand.shareId && (
                    <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
                      <div>
                        <h2 style={h2}>Client review link</h2>
                        <p style={sub}>
                          One permanent link for this account. Posts you send to review appear here automatically.
                        </p>
                      </div>
                      <ReviewLinkEditor
                        shareId={brand.shareId}
                        initialSlug={brand.shareSlug}
                        onSaved={(nextSlug) => {
                          setBrand((prev) => {
                            if (!prev) return prev
                            const updated = { ...prev, shareSlug: nextSlug }
                            saveBrand(updated)
                            return updated
                          })
                          try {
                            localStorage.removeItem('gr-share-links')
                          } catch {
                            /* ignore */
                          }
                          flash()
                        }}
                      />
                    </section>
                  )}

                  <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div>
                      <h2 style={h2}>Account brief</h2>
                      <p style={sub}>
                        What the planner reads before drafting anything for this account.
                      </p>
                    </div>
                    <BrandBriefEditor brief={brief} onChange={saveBrief} editing />
                  </section>

                  {brand && (
                    <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
                      <div>
                        <h2 style={h2}>Content pillars</h2>
                        <p style={sub}>
                          Click a name to rename it, or drop one. These decide the shape of every week you plan.
                          {isClient ? ' A client account has no Personal pillar — a brand is not a person.' : ''}
                        </p>
                      </div>
                      <PillarsEditor brand={brand} onSaved={flash} />
                    </section>
                  )}

                  <section style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
                    <div>
                      <h2 style={h2}>When it posts</h2>
                      <p style={sub}>
                        Pause a day and it contributes nothing. Add a time and the week can fill it.
                      </p>
                    </div>
                    {brand && (
                      <ScheduleEditor channels={effective} overrides={overrides} onChange={saveSchedule} compact />
                    )}
                  </section>

                  {brand && (
                    <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <h2 style={h2}>Connected channels</h2>
                        <span className="gr-chip" style={{ marginLeft: 'auto' }}>
                          {brand.channels.length} {brand.channels.length === 1 ? 'channel' : 'channels'}
                        </span>
                      </div>

                      {brand.channels.length === 0 ? (
                        <p style={sub}>No channels connected in Buffer yet.</p>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                          {brand.channels.map((c, idx) => {
                            const plat = platform(c.service).label
                            return (
                              <div key={c.id}>
                                {idx > 0 && <div style={divider} />}
                                <div
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 12,
                                    paddingTop: idx > 0 ? 10 : 0,
                                    flexWrap: 'wrap',
                                    minWidth: 0,
                                  }}
                                >
                                  <PlatformIcon service={c.service} size={16} />
                                  <div style={{ flex: '1 1 160px', minWidth: 0 }}>
                                    <div style={{ fontSize: 'var(--gr-fs-m)', fontWeight: 500, color: 'var(--ink)' }}>
                                      {c.name || plat}
                                    </div>
                                    <div style={{ fontSize: 'var(--gr-fs-s)', color: 'var(--ink-subtle)' }}>
                                      {plat}
                                      {c.descriptor ? ` · ${c.descriptor}` : ''}
                                      {c.timezone ? ` · ${c.timezone}` : ''}
                                    </div>
                                  </div>
                                  <span className="gr-chip" data-tone={c.isQueuePaused ? 'wait' : 'ok'}>
                                    {c.isQueuePaused ? 'Queue paused' : 'Active'}
                                  </span>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </section>
                  )}
                </div>
              </div>

              <div
                role="tabpanel"
                id="panel-profile"
                aria-labelledby="tab-profile"
                hidden={tab !== 'profile'}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 18, minWidth: 0 }}>
                  <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 18 }}>
                    <OwnerNameField onSaved={() => setBrand((b) => (b ? { ...b } : b))} />

                    {brand && (
                      <>
                        <div style={divider} />
                      </>
                    )}

                    {isClient && (
                      <>
                        <div style={divider} />
                        <NotifySettings />
                      </>
                    )}

                    <div style={divider} />
                    <TourButton />
                  </section>

                  <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div>
                      <div style={{ fontSize: 'var(--gr-fs-m)', fontWeight: 600, color: 'var(--ink)' }}>
                        {brand?.orgName}
                      </div>
                      <div style={{ fontSize: 'var(--gr-fs-s)', color: 'var(--ink-subtle)', marginTop: 2 }}>
                        {isClient ? 'Client account' : 'Your own account'} · {brand?.channels.length ?? 0}{' '}
                        {(brand?.channels.length ?? 0) === 1 ? 'channel' : 'channels'}
                      </div>
                    </div>

                    <div style={divider} />

                    <div style={actionRow}>
                      <div style={{ flex: '1 1 240px', minWidth: 0 }}>
                        <div style={{ fontSize: 'var(--gr-fs-m)', fontWeight: 600 }}>Sign out</div>
                        <div style={sub}>
                          Ends this session. Your account, its setup and your Buffer drafts stay exactly
                          where they are.
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn-ghost"
                        onClick={signOut}
                        disabled={busyAuth !== null}
                      >
                        {busyAuth === 'signout' ? 'Signing out…' : 'Sign out'}
                      </button>
                    </div>

                    <div style={divider} />

                    <div style={actionRow}>
                      <div style={{ flex: '1 1 240px', minWidth: 0 }}>
                        <div style={{ fontSize: 'var(--gr-fs-m)', fontWeight: 600 }}>Delete account</div>
                        <div style={sub}>
                          {confirmOut
                            ? 'Removes the account and its setup from Greenroom. Your drafts and posts stay in Buffer.'
                            : 'Makes this account new again. Your drafts and posts stay in Buffer.'}
                        </div>
                      </div>
                      {confirmOut ? (
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="btn-ghost"
                            onClick={() => setConfirmOut(false)}
                            disabled={busyAuth !== null}
                            autoFocus
                          >
                            Keep
                          </button>
                          <button
                            type="button"
                            className="btn-danger"
                            onClick={deleteAccount}
                            disabled={busyAuth !== null}
                            style={{ background: 'var(--stop)', color: 'var(--stop-ink)' }}
                          >
                            {busyAuth === 'delete' ? 'Deleting…' : 'Delete'}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="btn-ghost"
                          onClick={() => setConfirmOut(true)}
                          disabled={busyAuth !== null}
                        >
                          Delete account
                        </button>
                      )}
                    </div>
                  </section>
                </div>
              </div>
            </>
          )}
        </div>
      </section>

      <style>{`
        .gr-profile-tabs {
          max-width: 100%;
          overflow-x: auto;
        }
        .gr-profile-tab {
          position: relative;
          white-space: nowrap;
        }
        .gr-profile-tab[aria-selected='true']::after {
          content: '';
          position: absolute;
          inset: auto 10px 2px;
          border-block-end: 2px solid var(--accent);
          border-radius: 1px;
        }
        @media (max-width: 600px) {
          .gr-profile-shell {
            grid-template-columns: minmax(0, 1fr) !important;
          }
        }
      `}</style>
    </main>
  )
}

const h2: React.CSSProperties = {
  fontSize: 16,
  fontWeight: 600,
  letterSpacing: '-0.015em',
  color: 'var(--ink)',
}
const sub: React.CSSProperties = {
  fontSize: 'var(--gr-fs-s)',
  color: 'var(--ink-subtle)',
  marginTop: 3,
  lineHeight: 1.5,
}
const divider: React.CSSProperties = {
  height: 1,
  background: 'var(--line)',
}
const actionRow: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 14,
  flexWrap: 'wrap',
  minWidth: 0,
}
