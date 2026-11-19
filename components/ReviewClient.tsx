'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import PlatformIcon from '@/components/PlatformIcon'
import Logo from '@/components/Logo'
import PostPreview from '@/components/PostPreview'
import ThemeSwitcher from '@/components/ThemeSwitcher'
import Tour from '@/components/Tour'
import { CLIENT_TOUR_KEY, clientLinkTour } from '@/lib/tour'
import { platform } from '@/lib/platforms'
import { toast } from '@yusufceng1z/ding-react'

type SharedPost = {
  id: string
  channelId: string
  service: string
  channelName: string
  dueAt: string
  text: string
  limit: number
  chars: number
  contentItemId?: string
  imageUrl?: string
}

type Note = { id: string; text: string; authorName: string; createdAt: string }

type Data = {
  orgName: string
  owner: string
  demo: boolean
  /** The version of the share this page is showing. */
  ts?: number
  posts: SharedPost[]
  threads: Record<string, Note[]>
  /** Post ids already approved. The demo keeps these on the server. */
  approved?: string[]
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

function fmtDay(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
}

/**
 * The client's workspace.
 *
 * This is not a link to one post — it is the shared calendar. The client reads the
 * month, opens any post, writes a note on it, and approves what is ready. Nothing
 * here mentions pillars, prompts or how a draft was made: the client sees the work
 * and the conversation, which is the whole point of the surface.
 *
 * A note is just a note. The client types @ to address the studio — the name comes
 * from the account, so nobody has to fill in a form before they can say anything.
 */
export default function ReviewClient({ token }: { token: string }) {
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  /** The client's tour: shown once when they open the link, replayable from the header. */
  const [tourOpen, setTourOpen] = useState(false)

  useEffect(() => {
    if (!data) return
    try {
      if (localStorage.getItem(CLIENT_TOUR_KEY) === '1') return
    } catch {
      /* storage blocked: showing it beats skipping it silently */
    }
    setTourOpen(true)
  }, [data])

  function closeTour() {
    setTourOpen(false)
    try {
      localStorage.setItem(CLIENT_TOUR_KEY, '1')
    } catch {
      /* storage may be blocked */
    }
  }
  // Approvals live in Buffer, but the page has no way to ask Buffer which posts are
  // already scheduled, so the client's own view remembers what it approved. Without
  // this a reload put every post back to "waiting on you".
  const approvedKey = `gr-approved-${token}`
  const [approved, setApproved] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem(approvedKey)
      return new Set(raw ? (JSON.parse(raw) as string[]) : [])
    } catch {
      return new Set()
    }
  })
  const [cursor, setCursor] = useState(() => new Date())
  const [mentionOpen, setMentionOpen] = useState(false)
  const noteRef = useRef<HTMLTextAreaElement>(null)

  const load = useCallback(async () => {
    const res = await fetch(`/api/review/${token}`, { cache: 'no-store' })
    const body = await res.json()
    if (!res.ok) {
      setError(body?.error ?? 'This link did not open.')
      return
    }
    setData(body as Data)
    setSelected((s) => s ?? (body as Data).posts[0]?.id ?? null)
    // The demo keeps approvals on the server, so a reload can restore them.
    if (Array.isArray((body as Data).approved)) {
      const fromServer = new Set<string>((body as Data).approved)
      setApproved((local) => new Set<string>([...local, ...fromServer]))
    }
  }, [token])

  useEffect(() => {
    load().catch(() => setError('This link did not open. Check the address and try again.'))
  }, [load])

  // The calendar is shared, not snapshotted: the owner keeps adding posts, so the page
  // asks the cheap endpoint every few seconds and re-reads the whole thing only when the
  // share has actually changed. That endpoint touches no Buffer quota, which is what lets
  // it be this frequent — a new post shows up within seconds of being sent.
  useEffect(() => {
    const tick = async () => {
      if (document.hidden) return
      try {
        const res = await fetch(`/api/review/${token}?light=1`, { cache: 'no-store' })
        if (!res.ok) return
        const light = (await res.json()) as { ts?: number; approved?: string[] }
        if (Array.isArray(light.approved)) {
          setApproved((prev) => new Set([...prev, ...light.approved!]))
        }
        // A different version means posts were added or removed: read it properly.
        if (!data || (light.ts && light.ts !== data.ts)) await load()
      } catch {
        /* a missed poll is not worth a message */
      }
    }
    // Five seconds, because this poll costs nothing: it reads Greenroom's own store and
    // never touches Buffer. A post sent by the owner appears almost as they click.
    const timer = window.setInterval(tick, 5_000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [load, data, token])

  const post = data?.posts.find((p) => p.id === selected) ?? null
  const thread = post ? (data?.threads[post.id] ?? []) : []

  const byDate = useMemo(() => {
    const m = new Map<string, SharedPost[]>()
    for (const p of data?.posts ?? []) {
      const key = new Date(p.dueAt).toDateString()
      m.set(key, [...(m.get(key) ?? []), p])
    }
    for (const list of m.values()) list.sort((a, b) => a.dueAt.localeCompare(b.dueAt))
    return m
  }, [data])

  const grid = useMemo(() => {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1)
    const start = new Date(first)
    start.setDate(first.getDate() - ((first.getDay() + 6) % 7))
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start)
      d.setDate(start.getDate() + i)
      return d
    })
  }, [cursor])

  const today = new Date().toDateString()
  const pending = (data?.posts ?? []).filter((p) => !approved.has(p.id)).length

  /** Members the client can address. The studio's name comes from the account. */
  const members = useMemo(
    () => (data ? [{ name: data.owner, role: 'Studio' }] : []),
    [data],
  )

  function onNoteChange(value: string, caret: number) {
    setNote(value)
    // Buffer needs no mention to attach a note to the item, and an @ the client did not
    // ask for is clutter in their own comment.
    setMentionOpen(false)
  }

  function insertMention(name: string) {
    const el = noteRef.current
    const caret = el?.selectionStart ?? note.length
    const before = note.slice(0, caret).replace(/@[A-Za-z0-9_-]*$/, '')
    const after = note.slice(caret)
    const next = `${before}@${name} ${after}`
    setNote(next)
    setMentionOpen(false)
    requestAnimationFrame(() => {
      el?.focus()
      const pos = before.length + name.length + 2
      el?.setSelectionRange(pos, pos)
    })
  }

  async function send(kind: 'comment' | 'approve') {
    if (!post) return
    setBusy(true)
    try {
      const res = await fetch(`/api/review/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: kind,
          postId: post.id,
          text: kind === 'comment' ? note : undefined,
          // No name form: the note is attributed to the client workspace itself.
          clientName: kind === 'comment' ? 'Client' : undefined,
        }),
      })
      // A refused or truncated response has no body to parse, and `res.json()` on an
      // empty body throws "Unexpected end of JSON input" — which is what the client saw
      // instead of "that did not go through".
      const raw = await res.text()
      let body: {
        ok?: boolean
        message?: string
        error?: string
        simulated?: boolean
        scheduled?: boolean
      } | null = null
      try {
        body = raw ? JSON.parse(raw) : null
      } catch {
        body = null
      }
      if (!res.ok || body?.ok === false) {
        throw new Error(
          body?.message ?? body?.error ?? `That did not go through (${res.status}). Try again.`,
        )
      }

      const info = body ?? {}
      if (kind === 'comment') {
        setNote('')
        setMentionOpen(false)
        toast.success(info.simulated ? 'Note saved on this post.' : `Note sent — ${data?.owner ?? 'the studio'} has it.`)
        await load()
      } else {
        setApproved((a) => {
          const next = new Set(a).add(post.id)
          try {
            localStorage.setItem(approvedKey, JSON.stringify([...next]))
          } catch {
            /* the page still shows it for this visit */
          }
          return next
        })
        // Approved is approved, whether or not Buffer takes the scheduling step now.
        if (info.scheduled === false) {
          toast.info(info.message ?? 'Approved. Scheduling will follow.')
        } else {
          toast.success(
            info.simulated
              ? 'Approved. It goes into the schedule.'
              : `Approved — scheduled for ${fmtDay(post.dueAt)} at ${fmtTime(post.dueAt)}.`,
          )
        }
      }
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  if (error) {
    return (
      <main style={{ minHeight: '100svh', display: 'grid', placeItems: 'center', padding: 24 }}>
        <div style={{ maxWidth: 460, display: 'flex', flexDirection: 'column', gap: 14, textAlign: 'center' }}>
          <Logo size={40} />
          <h1 style={{ fontSize: 24, fontWeight: 600, letterSpacing: '-0.03em' }}>This link did not open</h1>
          <p style={{ fontSize: 14, color: 'var(--ink-muted)', lineHeight: 1.6 }}>{error}</p>
        </div>
      </main>
    )
  }

  if (!data) {
    return (
      <main style={{ minHeight: '100svh', padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="skeleton" style={{ height: 40, width: 260, borderRadius: 10 }} />
        <div className="skeleton" style={{ flex: 1, borderRadius: 14 }} />
      </main>
    )
  }

  const monthLabel = cursor.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })

  return (
    <main style={{ minHeight: '100svh', display: 'flex', flexDirection: 'column' }}>
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '16px 26px',
          borderBottom: '1px solid var(--line)',
        }}
      >
        <div
          style={{
            width: 34,
            height: 34,
            borderRadius: 10,
            background: 'var(--surface-2)',
            display: 'grid',
            placeItems: 'center',
            fontSize: 12,
            fontWeight: 700,
            color: 'var(--ink-muted)',
          }}
        >
          {data.owner
            .split(/\s+/)
            .slice(0, 2)
            .map((w) => w[0]?.toUpperCase() ?? '')
            .join('')}
        </div>
        <div>
          <div style={{ fontSize: 14, fontWeight: 600 }}>{data.owner}</div>
          <div style={{ fontSize: 12, color: 'var(--ink-subtle)' }}>
            {data.owner && !/^my organi[sz]ation$/i.test(data.owner)
              ? `shared ${data.owner}'s content calendar with you`
              : 'shared their content calendar with you'}
          </div>
        </div>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 14 }}>
          <button
            className="btn-ghost"
            onClick={() => {
              try {
                localStorage.removeItem(CLIENT_TOUR_KEY)
              } catch {
                /* storage may be blocked; the tour still opens */
              }
              setTourOpen(true)
            }}
            style={{ fontSize: 12, padding: '6px 12px' }}
          >
            Take the tour
          </button>
          <span style={{ fontSize: 12.5, color: pending === 0 ? 'var(--ok)' : 'var(--ink-muted)' }}>
            {pending === 0 ? 'Everything approved' : `${pending} waiting on you`}
          </span>
          <ThemeSwitcher compact />
        </div>
      </header>

      <Tour steps={clientLinkTour} open={tourOpen} onClose={closeTour} />

      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 400px', overflow: 'hidden' }}>
        {/* calendar */}
        <section style={{ padding: '22px 26px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h1 style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-0.03em' }}>{monthLabel}</h1>
            <span style={{ fontSize: 12.5, color: 'var(--ink-subtle)' }}>
              {data.posts.length} {data.posts.length === 1 ? 'post' : 'posts'}
            </span>
            <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
              <button
                className="btn-ghost"
                aria-label="Previous month"
                onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
                style={{ padding: '5px 11px' }}
              >
                ‹
              </button>
              <button
                className="btn-ghost"
                aria-label="Next month"
                onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
                style={{ padding: '5px 11px' }}
              >
                ›
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0,1fr))', gap: 6 }}>
            {WEEKDAYS.map((d) => (
              <div key={d} style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '.06em', color: 'var(--ink-subtle)', padding: '0 2px 4px' }}>
                {d.toUpperCase()}
              </div>
            ))}
            {grid.map((d) => {
              const posts = byDate.get(d.toDateString()) ?? []
              const outside = d.getMonth() !== cursor.getMonth()
              const isToday = d.toDateString() === today
              return (
                <div
                  key={d.toISOString()}
                  style={{
                    minHeight: 92,
                    borderRadius: 10,
                    padding: 7,
                    background: outside ? 'transparent' : 'var(--surface)',
                    border: isToday ? '1px solid var(--accent)' : '1px solid transparent',
                    opacity: outside ? 0.4 : 1,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                  }}
                >
                  <div style={{ fontSize: 11, color: 'var(--ink-subtle)', fontWeight: 600 }}>{d.getDate()}</div>
                  {posts.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setSelected(p.id)}
                      className="post-row"
                      data-tour="client-post"
                      style={{
                        textAlign: 'left',
                        border: 0,
                        borderRadius: 6,
                        padding: '4px 6px',
                        background: selected === p.id ? 'var(--surface-2)' : 'transparent',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 5,
                        color: 'var(--ink)',
                        outline: selected === p.id ? '1px solid var(--accent)' : 'none',
                      }}
                    >
                      <PlatformIcon service={p.service} size={10} />
                      <span
                        style={{
                          fontSize: 10.5,
                          lineHeight: 1.3,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {p.text.slice(0, 26)}
                      </span>
                      {approved.has(p.id) && <span className="lamp lamp-ok" style={{ marginLeft: 'auto' }} />}
                    </button>
                  ))}
                </div>
              )
            })}
          </div>
        </section>

        {/* the post and the conversation */}
        <aside
          style={{
            borderLeft: '1px solid var(--line)',
            padding: '20px 22px',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
            overflowY: 'auto',
          }}
        >
          {!post && (
            <p style={{ fontSize: 13.5, color: 'var(--ink-muted)', lineHeight: 1.6 }}>
              Nothing in this month yet. Pick a post from the calendar.
            </p>
          )}

          {post && (
            <>
              <div>
                <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--ink-subtle)' }}>
                  {platform(post.service).label} · {fmtDay(post.dueAt)} at {fmtTime(post.dueAt)}
                </div>
              </div>

              <PostPreview
                service={post.service}
                channelName={post.channelName}
                text={post.text}
                imageUrl={post.imageUrl}
                dueAt={post.dueAt}
              />

              <div>
                <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--ink-subtle)', marginBottom: 8 }}>
                  Notes
                </div>
                {thread.length === 0 && (
                  <p style={{ fontSize: 12.5, color: 'var(--ink-subtle)' }}>No notes on this one yet.</p>
                )}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {thread.map((n) => (
                    <div
                      key={n.id}
                      className="msg-in"
                      style={{ background: 'var(--surface)', borderRadius: 10, padding: '9px 12px' }}
                    >
                      <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--ink-muted)', marginBottom: 3 }}>
                        {n.authorName}
                      </div>
                      <div style={{ fontSize: 13, lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>{n.text}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <textarea
                  ref={noteRef}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setMentionOpen(false)
                  }}
                  placeholder="Leave a note"
                  rows={3}
                  aria-label="Leave a note"
                  style={{
                    background: 'var(--surface)',
                    border: '1px solid var(--line)',
                    borderRadius: 10,
                    padding: '10px 12px',
                    fontSize: 13.5,
                    lineHeight: 1.5,
                    color: 'var(--ink)',
                    resize: 'vertical',
                    outline: 'none',
                  }}
                />

                {mentionOpen && members.length > 0 && (
                  <div
                    role="listbox"
                    aria-label="Mention someone"
                    style={{
                      position: 'absolute',
                      bottom: 'calc(100% - 64px)',
                      left: 0,
                      right: 0,
                      background: 'var(--surface-2)',
                      border: '1px solid var(--line)',
                      borderRadius: 10,
                      padding: 4,
                      boxShadow: '0 12px 28px rgba(0,0,0,.35)',
                      zIndex: 5,
                    }}
                  >
                    {members.map((m) => (
                      <button
                        key={m.name}
                        role="option"
                        aria-selected={false}
                        onClick={() => insertMention(m.name)}
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          border: 0,
                          background: 'transparent',
                          borderRadius: 7,
                          padding: '8px 10px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          color: 'var(--ink)',
                        }}
                      >
                        <span
                          style={{
                            width: 22,
                            height: 22,
                            borderRadius: 6,
                            background: 'var(--surface)',
                            display: 'grid',
                            placeItems: 'center',
                            fontSize: 10,
                            fontWeight: 700,
                            color: 'var(--ink-muted)',
                          }}
                        >
                          {m.name.slice(0, 1).toUpperCase()}
                        </span>
                        <span style={{ fontSize: 13, fontWeight: 600 }}>{m.name}</span>
                        <span style={{ fontSize: 11.5, color: 'var(--ink-subtle)', marginLeft: 'auto' }}>{m.role}</span>
                      </button>
                    ))}
                  </div>
                )}

                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    className="btn-ghost"
                    onClick={() => send('comment')}
                    disabled={busy || note.trim().length === 0}
                    style={{ flex: 1, opacity: busy || note.trim().length === 0 ? 0.45 : 1 }}
                  >
                    Send the note
                  </button>
                </div>
              </div>


              <button
                className="btn"
                onClick={() => send('approve')}
                disabled={busy || approved.has(post.id) || Date.parse(post.dueAt) < Date.now()}
                title={
                  Date.parse(post.dueAt) < Date.now() && !approved.has(post.id)
                    ? 'That time has passed — a post cannot be scheduled into the past.'
                    : undefined
                }
                style={{
                  opacity: busy || approved.has(post.id) || Date.parse(post.dueAt) < Date.now() ? 0.55 : 1,
                }}
              >
                {approved.has(post.id)
                  ? 'Approved'
                  : Date.parse(post.dueAt) < Date.now()
                    ? 'Missed'
                    : 'Approve'}
              </button>
            </>
          )}
        </aside>
      </div>
    </main>
  )
}
