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
export default function NotificationBell({ vertical = false }: { vertical?: boolean }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [notices, setNotices] = useState<Notice[]>([])
  const [unread, setUnread] = useState(0)
  const [isClient, setIsClient] = useState<boolean | null>(null)
  const [rect, setRect] = useState<{ top: number; right: number; maxHeight: number } | null>(null)

  const button = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)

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
    load()
    const id = window.setInterval(load, 30_000)
    return () => window.clearInterval(id)
  }, [load])

  /** Keep the panel glued to the button, and inside the viewport, while it is open. */
  const place = useCallback(() => {
    const el = button.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const gap = 8
    const top = r.bottom + gap
    const width = Math.min(320, window.innerWidth - 24)
    setRect({
      top,
      // Anchored to the button's right edge, but never allowed past either viewport edge.
      right: Math.max(12, Math.min(window.innerWidth - r.right, window.innerWidth - width - 12)),
      maxHeight: Math.max(180, Math.min(380, window.innerHeight - top - 16)),
    })
  }, [])

  useLayoutEffect(() => {
    if (!open) return
    place()
    const onResize = () => place()
    window.addEventListener('resize', onResize)
    window.addEventListener('scroll', onResize, true)
    return () => {
      window.removeEventListener('resize', onResize)
      window.removeEventListener('scroll', onResize, true)
    }
  }, [open, place])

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
        style={{
          position: 'relative',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          padding: vertical ? '9px 12px' : '6px 10px',
          borderRadius: vertical ? 6 : 100,
          border: '1px solid var(--line)',
          background: 'transparent',
          color: unread ? 'var(--ink)' : 'var(--ink-muted)',
          cursor: 'pointer',
        }}
      >
        <BellIcon />
        {unread > 0 && (
          <span
            aria-hidden="true"
            style={{
              minWidth: 16,
              height: 16,
              padding: '0 4px',
              borderRadius: 100,
              background: 'var(--accent)',
              color: 'var(--accent-ink)',
              fontSize: 10.5,
              fontWeight: 700,
              lineHeight: '16px',
              textAlign: 'center',
            }}
          >
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open &&
        rect &&
        createPortal(
          <div
            ref={panel}
            role="dialog"
            aria-label="Unread notes"
            style={{
              position: 'fixed',
              top: rect.top,
              right: rect.right,
              zIndex: 200,
              width: 'min(320px, calc(100vw - 24px))',
              maxHeight: rect.maxHeight,
              overflowY: 'auto',
              background: 'var(--ground)',
              border: '1px solid var(--line)',
              borderRadius: 10,
              boxShadow: '0 12px 32px rgba(0,0,0,.18)',
              padding: 8,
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
                style={{
                  display: 'block',
                  width: '100%',
                  textAlign: 'left',
                  border: 0,
                  borderRadius: 8,
                  background: n.read ? 'transparent' : 'var(--surface)',
                  padding: '9px 8px',
                  cursor: 'pointer',
                  color: 'var(--ink)',
                }}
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
                  <strong style={{ color: 'var(--ink)', fontWeight: 700 }}>{n.author}</strong>
                  <span>· {n.channelName}</span>
                  <span style={{ marginLeft: 'auto' }}>{when(n.at)}</span>
                  {!n.read && (
                    <span
                      aria-label="unread"
                      style={{ width: 6, height: 6, borderRadius: 100, background: 'var(--accent)', alignSelf: 'center' }}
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
