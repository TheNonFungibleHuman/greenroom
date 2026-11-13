'use client'

import { useCallback, useEffect, useState } from 'react'
import PlatformIcon from '@/components/PlatformIcon'
import Logo from '@/components/Logo'
import { platform } from '@/lib/platforms'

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
}

type Note = { id: string; text: string; authorName: string; createdAt: string }

type Data = {
  orgName: string
  owner: string
  demo: boolean
  posts: SharedPost[]
  threads: Record<string, Note[]>
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function dayIndex(iso: string) {
  return (new Date(iso).getDay() + 6) % 7
}

function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

function fmtDay(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
}

/**
 * The client's page. Deliberately free of anything about how the posts were made —
 * no pillars, no generation, no assistant. The client sees the week, the post as it
 * will appear, the conversation, and one decision to make.
 */
export default function ReviewClient({ token }: { token: string }) {
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const [clientName, setClientName] = useState('')
  const [busy, setBusy] = useState(false)
  const [approved, setApproved] = useState<Set<string>>(new Set())
  const [flash, setFlash] = useState<string | null>(null)

  const load = useCallback(async () => {
    const res = await fetch(`/api/review/${token}`, { cache: 'no-store' })
    const body = await res.json()
    if (!res.ok) {
      setError(body?.error ?? 'This link did not open.')
      return
    }
    setData(body as Data)
    setSelected((s) => s ?? (body as Data).posts[0]?.id ?? null)
  }, [token])

  useEffect(() => {
    load().catch(() => setError('This link did not open. Check the address and try again.'))
  }, [load])

  const post = data?.posts.find((p) => p.id === selected) ?? null
  const thread = post ? data?.threads[post.id] ?? [] : []

  async function send(kind: 'comment' | 'approve') {
    if (!post) return
    setBusy(true)
    setFlash(null)
    try {
      const res = await fetch(`/api/review/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: kind,
          postId: post.id,
          text: kind === 'comment' ? note : undefined,
          clientName: kind === 'comment' ? clientName || undefined : undefined,
        }),
      })
      const body = await res.json()
      if (!res.ok || body.ok === false) throw new Error(body?.message ?? body?.error ?? 'That did not go through.')

      if (kind === 'comment') {
        setNote('')
        setFlash(
          body.simulated
            ? 'Note saved. In the live app this appears in their Buffer and notifies them.'
            : `Note sent — ${body.mentioned ?? data?.owner ?? 'the studio'} has it in Buffer.`,
        )
        await load()
      } else {
        setApproved((a) => new Set(a).add(post.id))
        setFlash(
          body.simulated
            ? 'Approved. In the live app this schedules it in Buffer.'
            : `Approved — scheduled for ${fmtDay(post.dueAt)} at ${fmtTime(post.dueAt)}.`,
        )
      }
    } catch (e) {
      setFlash((e as Error).message)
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
      <main style={{ minHeight: '100svh', display: 'grid', placeItems: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, width: 420 }}>
          {[0, 1, 2].map((i) => (
            <div key={i} style={{ height: 56, borderRadius: 12, background: 'var(--surface)', opacity: 1 - i * 0.2 }} />
          ))}
        </div>
      </main>
    )
  }

  const byDay = DAYS.map((_, i) => data.posts.filter((p) => dayIndex(p.dueAt) === i))
  const pending = data.posts.filter((p) => !approved.has(p.id)).length

  return (
    <main style={{ minHeight: '100svh', display: 'flex', flexDirection: 'column' }}>
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '18px 28px',
          borderBottom: '1px solid var(--line)',
        }}
      >
        <div
          style={{
            width: 28,
            height: 28,
            borderRadius: 8,
            background: 'var(--surface-2)',
            display: 'grid',
            placeItems: 'center',
            fontSize: 11,
            fontWeight: 700,
            color: 'var(--ink-muted)',
          }}
        >
          {initials(data.orgName)}
        </div>
        <div>
          <div style={{ fontSize: 13.5, fontWeight: 600 }}>{data.orgName}</div>
          <div style={{ fontSize: 11.5, color: 'var(--ink-subtle)' }}>shared a week with you</div>
        </div>
        <div style={{ marginLeft: 'auto', fontSize: 12.5, color: 'var(--ink-subtle)' }}>
          {pending === 0 ? 'Everything approved' : `${pending} waiting on you`}
        </div>
      </header>

      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 420px', minHeight: 0 }}>
        {/* the week */}
        <section style={{ padding: '24px 28px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 600, letterSpacing: '-0.03em' }}>
              {data.posts.length ? `Week of ${fmtDay(data.posts[0].dueAt)}` : 'Nothing to review'}
            </h1>
            <p style={{ fontSize: 13.5, color: 'var(--ink-muted)', marginTop: 6, lineHeight: 1.55, maxWidth: '54ch' }}>
              Read the week, leave a note on anything, and approve what is ready. Approving puts it
              straight into the schedule.
            </p>
          </div>

          {byDay.map((posts, i) =>
            posts.length === 0 ? null : (
              <div key={i} style={{ display: 'grid', gridTemplateColumns: '58px minmax(0, 1fr)', gap: 12 }}>
                <div style={{ fontSize: 11.5, color: 'var(--ink-subtle)', paddingTop: 14, fontWeight: 500 }}>
                  <b style={{ display: 'block', fontSize: 13.5, color: 'var(--ink)', fontWeight: 600 }}>{DAYS[i]}</b>
                  {new Date(posts[0].dueAt).getDate()}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {posts.map((p) => {
                    const on = p.id === selected
                    const done = approved.has(p.id)
                    return (
                      <button
                        key={p.id}
                        onClick={() => {
                          setSelected(p.id)
                          setFlash(null)
                        }}
                        style={{
                          textAlign: 'left',
                          background: 'var(--surface)',
                          border: on ? '1px solid var(--accent)' : '1px solid transparent',
                          borderRadius: 12,
                          padding: '12px 15px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          color: 'var(--ink)',
                        }}
                      >
                        <span className={`lamp ${done ? 'lamp-ok' : 'lamp-wait'}`} />
                        <PlatformIcon service={p.service} size={13} />
                        <span
                          className="prose"
                          style={{
                            flex: 1,
                            minWidth: 0,
                            fontSize: 14.5,
                            lineHeight: 1.4,
                            overflow: 'hidden',
                            whiteSpace: 'nowrap',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {p.text}
                        </span>
                        <span style={{ fontSize: 11.5, color: 'var(--ink-subtle)', fontVariantNumeric: 'tabular-nums' }}>
                          {fmtTime(p.dueAt)}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            ),
          )}
        </section>

        {/* the post, the thread, the decision */}
        <aside
          style={{
            borderLeft: '1px solid var(--line)',
            padding: '22px 22px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
            overflowY: 'auto',
          }}
        >
          {post && (
            <>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-subtle)' }}>
                {platform(post.service).label} · {fmtDay(post.dueAt)} at {fmtTime(post.dueAt)}
              </div>

              {/* the post exactly as that network will show it */}
              <div className="card" style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 11 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: '50%',
                      background: 'var(--surface-2)',
                      display: 'grid',
                      placeItems: 'center',
                      fontSize: 11,
                      fontWeight: 700,
                      color: 'var(--ink-muted)',
                    }}
                  >
                    {initials(post.channelName || data.orgName)}
                  </div>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{post.channelName || data.orgName}</div>
                    <div style={{ fontSize: 11, color: 'var(--ink-subtle)' }}>Scheduled</div>
                  </div>
                </div>
                <div className="prose" style={{ fontSize: 16, lineHeight: 1.5, overflowWrap: 'anywhere' }}>
                  {post.text}
                </div>
              </div>

              {/* the thread, from Buffer */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {thread.map((n) => (
                  <div key={n.id} className="card" style={{ padding: '11px 14px', display: 'flex', gap: 10 }}>
                    <div
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: '50%',
                        background: 'var(--surface-2)',
                        display: 'grid',
                        placeItems: 'center',
                        fontSize: 9.5,
                        fontWeight: 700,
                        color: 'var(--ink-muted)',
                        flex: '0 0 auto',
                      }}
                    >
                      {initials(n.authorName)}
                    </div>
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 2 }}>{n.authorName}</div>
                      <div style={{ fontSize: 12.5, color: 'var(--ink-muted)', lineHeight: 1.5 }}>{n.text}</div>
                    </div>
                  </div>
                ))}
                {thread.length === 0 && (
                  <p style={{ fontSize: 12.5, color: 'var(--ink-subtle)' }}>No notes on this one yet.</p>
                )}
              </div>

              {/* comment */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 2 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, color: 'var(--ink-subtle)' }}>
                  <span
                    style={{
                      fontSize: 11.5,
                      fontWeight: 600,
                      color: 'var(--accent)',
                      background: 'var(--surface)',
                      border: '1px solid var(--line)',
                      borderRadius: 100,
                      padding: '2px 8px',
                    }}
                  >
                    @{data.owner}
                  </span>
                  is notified when you leave a note
                </div>

                <input
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Your name"
                  style={field}
                />
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={`Leave a note for ${data.owner}…`}
                  rows={3}
                  style={{ ...field, resize: 'vertical', fontFamily: 'inherit', lineHeight: 1.5 }}
                />
                <button
                  className="btn-ghost"
                  disabled={busy || !note.trim()}
                  onClick={() => send('comment')}
                  style={{ opacity: busy || !note.trim() ? 0.5 : 1 }}
                >
                  {busy ? 'Sending…' : 'Send the note'}
                </button>
              </div>

              <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <button
                  className="btn"
                  disabled={busy || approved.has(post.id)}
                  onClick={() => send('approve')}
                  style={{ width: '100%', opacity: busy || approved.has(post.id) ? 0.55 : 1 }}
                >
                  {approved.has(post.id) ? 'Approved' : 'Approve and schedule'}
                </button>
                <p style={{ fontSize: 11, color: 'var(--ink-subtle)', textAlign: 'center', lineHeight: 1.45 }}>
                  Approving schedules it for {fmtDay(post.dueAt)} at {fmtTime(post.dueAt)}.
                </p>
              </div>

              {flash && (
                <div
                  style={{
                    fontSize: 12.5,
                    lineHeight: 1.5,
                    color: 'var(--ink)',
                    background: 'var(--surface)',
                    borderRadius: 10,
                    padding: '10px 12px',
                  }}
                >
                  {flash}
                </div>
              )}
            </>
          )}
        </aside>
      </div>
    </main>
  )
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')
}

const field: React.CSSProperties = {
  background: 'var(--surface)',
  border: '1px solid var(--line)',
  borderRadius: 10,
  padding: '10px 12px',
  fontSize: 13,
  color: 'var(--ink)',
  outline: 'none',
  width: '100%',
}
