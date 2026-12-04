'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/navigation'

export type Notice = {
  id: string
  at: string
  kind: 'note' | 'approved'
  text: string
  author: string
  postId: string
  postText: string
  channelName: string
  weekOffset: number
  read: boolean
}

function BellIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M13.7 21a2 2 0 0 1-3.4 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

function when(iso: string) {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  if (mins < 1440) return `${Math.round(mins / 60)}h ago`
  return `${Math.round(mins / 1440)}d ago`
}

/**
 * The client's feedback, where the owner will see it.
 *
 * The panel is rendered into `document.body` and positioned from the button's rectangle,
 * not nested beside the button. Nested, it inherited the rail's clipping and its left
 * edge was cut off — a popup that cannot show its own text is worse than no popup.
 */
export default function NotificationBell({
  vertical = false,
  dock = false,
}: {
  vertical?: boolean
  dock?: boolean
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [entered, setEntered] = useState(false)
  const [notices, setNotices] = useState<Notice[]>([])
  const [unread, setUnread] = useState(0)
  const [isClient, setIsClient] = useState<boolean | null>(null)
  const [rect, setRect] = useState<{
    top?: number
    bottom?: number
    right: number
    maxHeight: number
    origin: string
  } | null>(null)

  const button = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const exitTimer = useRef<number | null>(null)

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/notifications', { cache: 'no-store' })
      if (!res.ok) return
      const body = (await res.json()) as { notices?: Notice[]; unread?: number; client?: boolean }
      setIsClient(body.client !== false)
      setNotices(Array.isArray(body.notices) ? body.notices : [])
      setUnread(body.unread ?? 0)
    } catch {
      /* the bell is not worth an error state */
    }
  }, [])

  useEffect(() => {
    const tick = () => {
      if (!document.hidden) void load()
    }
    void load()
    const id = window.setInterval(tick, 30_000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [load])

  /** Keep the panel glued to the button, and inside the viewport, while it is open. */
  const place = useCallback(() => {
    const el = button.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const gap = 8
    const width = Math.min(320, window.innerWidth - 24)
    // At the bottom of the rail there is no room below the bell, so the panel
    // opens upward instead of hanging off the screen. Measure it once it exists.
    const panelH = panel.current?.offsetHeight ?? 0
    const below = window.innerHeight - r.bottom - 12
    const above = r.top - 12
    const openUp = panelH > 0 ? below < Math.min(panelH, 320) && above > below : below < 220 && above > below
    const nextRight = Math.max(12, Math.min(window.innerWidth - r.right, window.innerWidth - width - 12))
    const panelLeft = window.innerWidth - nextRight - width
    const btnCenterX = r.left + r.width / 2
    const originX = Math.round(Math.max(16, Math.min(width - 16, btnCenterX - panelLeft)))
    setRect({
      top: openUp ? undefined : r.bottom + gap,
      bottom: openUp ? window.innerHeight - r.top + gap : undefined,
      // Anchored to the button's right edge, but never allowed past either viewport edge.
      right: nextRight,
      maxHeight: Math.max(180, Math.min(420, openUp ? above : below)),
      origin: `${originX}px ${openUp ? '100%' : '0%'}`,
    })
  }, [])

  useEffect(() => {
    if (exitTimer.current !== null) {
      window.clearTimeout(exitTimer.current)
      exitTimer.current = null
    }
    if (open) {
      setMounted(true)
      const id = requestAnimationFrame(() => setEntered(true))
      return () => cancelAnimationFrame(id)
    }
    setEntered(false)
    if (mounted) {
      exitTimer.current = window.setTimeout(() => {
        exitTimer.current = null
        setMounted(false)
      }, 120)
    }
    return () => {
      if (exitTimer.current !== null) {
        window.clearTimeout(exitTimer.current)
        exitTimer.current = null
      }
    }
  }, [open, mounted])

  useLayoutEffect(() => {
    if (!mounted) return
    place()
    // The first pass runs before the panel exists; one frame later it can be
    // measured and flipped to the correct side.
    const id = requestAnimationFrame(() => place())
    const onResize = () => place()
    window.addEventListener('resize', onResize)
    window.addEventListener('scroll', onResize, true)
    return () => {
      cancelAnimationFrame(id)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('scroll', onResize, true)
    }
  }, [mounted, place])

  // Click anywhere outside the panel or the button, and it closes.
  useEffect(() => {
    if (!open) return
    const away = (e: MouseEvent) => {
      const t = e.target as Node
      if (panel.current?.contains(t) || button.current?.contains(t)) return
      setOpen(false)
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', away)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', away)
      document.removeEventListener('keydown', esc)
    }
  }, [open])

  // The panel takes focus when it opens (so Tab reaches the notes and Esc has a
  // target), and gives focus back to the bell if it was inside when it closed.
  useEffect(() => {
    if (!open) return
    const id = window.setTimeout(() => panel.current?.focus(), 0)
    const ring = button.current
    return () => {
      window.clearTimeout(id)
      if (panel.current?.contains(document.activeElement)) {
        panel.current?.blur()
        ring?.focus()
      }
    }
  }, [open])

  async function openNotice(n: Notice) {
    setOpen(false)
    try {
      await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: n.id }),
      })
    } catch {
      /* opening the post matters more than clearing the dot */
    }
    setUnread((u) => Math.max(0, u - (n.read ? 0 : 1)))

    // Tell the week to open this post, then go there. The event is what makes it work
    // when the week is already open — a router.push alone changes the URL and nothing
    // else, because the page has already mounted with its drafts.
    try {
      window.dispatchEvent(
        new CustomEvent('gr:open-post', {
          detail: {
            id: n.postId,
            week: n.weekOffset,
            // Carry the note itself. The week's own note poll runs on a timer, so opening
            // a notification before it ticks used to show an empty thread with nothing to
            // highlight — the one thing the click was for.
            note: { text: n.text, author: n.author, at: n.at },
          },
        }),
      )
    } catch {
      /* the URL below still carries it for a fresh load */
    }
    router.push(`/week?w=${n.weekOffset}&post=${encodeURIComponent(n.postId)}`)
  }

  async function markAll() {
    try {
      await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ all: true }),
      })
      setNotices((list) => list.map((n) => ({ ...n, read: true })))
      setUnread(0)
    } catch {
      /* nothing to say */
    }
  }

  // A personal account has nobody to hear from, so it gets no bell at all — but only
  // once we know that. Waiting for the answer used to render nothing at all, so a slow
  // or failed call looked exactly like 'the bell disappeared'.
  if (isClient === false) return null

  return (
    <>
      <button
        ref={button}
        type="button"
        data-tour="bell"
        onClick={() => setOpen((o) => !o)}
        aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
        aria-expanded={open}
        aria-haspopup="dialog"
        data-tip={dock ? 'Notifications' : undefined}
        className={dock ? 'gr-rail-action gr-tip' : vertical ? 'gr-rail-link' : undefined}
        style={
          vertical || dock
            ? undefined
            : {
                position: 'relative',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                padding: '6px 10px',
                borderRadius: 8,
                border: 0,
                background: 'var(--gr-lift-2)',
                boxShadow: 'inset 0 0 0 1px var(--line)',
                color: unread ? 'var(--ink)' : 'var(--ink-muted)',
                cursor: 'pointer',
              }
        }
        data-active={vertical && open ? 'true' : undefined}
      >
        <BellIcon />
        {vertical && !dock && <span className="gr-rail-label">Notes</span>}
        {unread > 0 &&
          (dock ? (
            <span className="gr-rail-pip" aria-hidden="true" />
          ) : (
            <span
              aria-hidden="true"
              style={{
                marginLeft: vertical ? 'auto' : 0,
                minWidth: 18,
                height: 18,
                padding: '0 5px',
                borderRadius: 999,
                background: 'var(--gr-lift-2)',
                boxShadow: 'inset 0 0 0 1px var(--line)',
                color: 'var(--ink)',
                fontSize: 11,
                fontWeight: 600,
                lineHeight: '18px',
                textAlign: 'center',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {unread > 9 ? '9+' : unread}
            </span>
          ))}
      </button>

      {mounted &&
        rect &&
        createPortal(
          <div
            ref={panel}
            role="dialog"
            aria-label="Notifications"
            aria-hidden={!open}
            tabIndex={-1}
            className="gr-bell-popover"
            data-open={entered ? 'true' : 'false'}
            style={{
              position: 'fixed',
              top: rect.top,
              bottom: rect.bottom,
              right: rect.right,
              zIndex: 200,
              width: 'min(320px, calc(100vw - 24px))',
              maxHeight: rect.maxHeight,
              overflowY: 'auto',
              overscrollBehavior: 'contain',
              background: 'var(--solid)',
              color: 'var(--ink)',
              borderRadius: 12,
              boxShadow:
                'inset 0 0 0 1px var(--line-2), inset 0 1px 0 rgba(255,255,255,.06), var(--gr-float-shadow)',
              padding: 8,
              outline: 'none',
              transformOrigin: rect.origin,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '2px 4px 8px',
              }}
            >
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  letterSpacing: '.04em',
                  textTransform: 'uppercase',
                  color: 'var(--ink-muted)',
                }}
              >
                Notes
              </span>
              {unread > 0 && (
                <button
                  type="button"
                  onClick={markAll}
                  style={{
                    marginLeft: 'auto',
                    border: 0,
                    background: 'transparent',
                    color: 'var(--ink-muted)',
                    fontSize: 11.5,
                    cursor: 'pointer',
                    padding: 0,
                  }}
                >
                  Mark all read
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close notifications"
                style={{
                  marginLeft: unread > 0 ? 6 : 'auto',
                  width: 24,
                  height: 24,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: 0,
                  borderRadius: 6,
                  background: 'transparent',
                  color: 'var(--ink-muted)',
                  cursor: 'pointer',
                }}
              >
                <svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            {notices.length === 0 && (
              <p style={{ margin: 0, padding: '10px 6px', fontSize: 13, color: 'var(--ink-muted)' }}>
                Nothing yet. When a client leaves a note on a shared post, it lands here.
              </p>
            )}

            {notices.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => openNotice(n)}
                className="gr-note"
                data-unread={n.read ? 'false' : 'true'}
              >
                <span
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    gap: 6,
                    fontSize: 11.5,
                    color: 'var(--ink-muted)',
                    flexWrap: 'wrap',
                  }}
                >
                  <strong style={{ color: 'var(--ink)', fontWeight: 600 }}>{n.author}</strong>
                  <span>· {n.channelName}</span>
                  <span style={{ marginLeft: 'auto' }}>{when(n.at)}</span>
                  {!n.read && (
                    <span
                      aria-label="unread"
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: 999,
                        background: 'var(--lamp-wait)',
                        alignSelf: 'center',
                        boxShadow: '0 0 0 2px var(--solid)',
                      }}
                    />
                  )}
                </span>
                <span style={{ display: 'block', fontSize: 13, lineHeight: 1.4, marginTop: 3 }}>
                  {n.kind === 'approved' ? 'Approved this post.' : `“${n.text}”`}
                </span>
                {n.postText && (
                  <span style={{ display: 'block', fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 2 }}>
                    on “{n.postText.slice(0, 48)}
                    {n.postText.length > 48 ? '…' : ''}”
                  </span>
                )}
              </button>
            ))}
          </div>,
          document.body,
        )}
    </>
  )
}
