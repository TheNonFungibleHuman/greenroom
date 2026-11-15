'use client'

import { useMemo, useState } from 'react'
import PlatformIcon from './PlatformIcon'
import PostPreview from './PostPreview'
import { fallbackLimit, platform } from '@/lib/platforms'
import type { Channel } from '@/lib/buffer'
import { readBrand } from '@/lib/client-store'
import { pillarsFor } from '@/lib/seed'
import type { Draft } from './Preflight'

/** Networks where a thread is a real thing rather than a made-up concept. */
const THREADABLE = new Set(['twitter', 'x', 'threads', 'bluesky', 'mastodon'])

/**
 * Writing one yourself.
 *
 * Not every post starts with the assistant, and pretending otherwise makes the
 * product useless to anyone who already knows what they want to say. This is the
 * other door into the same week: pick the channels, write it, add a thread if the
 * network allows one, attach an image, set the time.
 *
 * Multiple channels produce one draft each, because a post belongs to a channel.
 * That is also where adapting comes in — the same words rarely fit all of them.
 */
export default function Composer({
  channels,
  defaultDate,
  onClose,
  onSave,
}: {
  channels: Channel[]
  defaultDate: Date
  onClose: () => void
  onSave: (drafts: Draft[]) => void
}) {
  const [picked, setPicked] = useState<string[]>(channels[0] ? [channels[0].id] : [])
  const [segments, setSegments] = useState<string[]>([''])
  const [imageUrl, setImageUrl] = useState('')
  const [urlDraft, setUrlDraft] = useState('')
  const [uploading, setUploading] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const [when, setWhen] = useState(() => toLocalInput(defaultDate))
  const [adapted, setAdapted] = useState<Record<string, string>>({})

  // The datetime field is the browser's wall clock, but the schedule is the channel's.
  // A 09:00 London slot opens as 13:00 for someone in UTC+4, and without saying which
  // clock it is, that reads as the wrong time — or worse, invites them to "fix" it.
  const primaryChannel = channels.find((c) => picked.includes(c.id)) ?? channels[0]
  const channelTz = primaryChannel?.timezone ?? 'UTC'
  const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone
  const channelClock = (() => {
    const d = new Date(when)
    if (Number.isNaN(d.getTime()) || channelTz === browserTz) return null
    try {
      return new Intl.DateTimeFormat('en-GB', {
        timeZone: channelTz,
        weekday: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }).format(d)
    } catch {
      return null
    }
  })()
  // A post written by hand still does a job; the writer picks which. Hardcoding
  // Opinion labelled every manual post as an opinion, including the ones that taught.
  const pillarChoices = useMemo(() => {
    try {
      const b = readBrand()
      return pillarsFor(b?.accountType ?? 'personal')
    } catch {
      return pillarsFor('personal')
    }
  }, [])
  const [pillar, setPillar] = useState<string>('Opinion')
  const [adapting, setAdapting] = useState(false)
  const [adaptNote, setAdaptNote] = useState<string | null>(null)

  const selected = channels.filter((c) => picked.includes(c.id))
  const threadable = selected.some((c) => THREADABLE.has(c.service))
  const root = segments[0] ?? ''

  // The tightest limit among the picked channels is the one that decides whether
  // this can be sent at all, so that is the one shown.
  const tightest = useMemo(() => {
    if (selected.length === 0) return { limit: 0, label: '' }
    return selected
      .map((c) => ({ limit: fallbackLimit(c.service), label: platform(c.service).label }))
      .sort((a, b) => a.limit - b.limit)[0]
  }, [selected])

  const over = tightest.limit > 0 && root.length > tightest.limit
  const canSave = picked.length > 0 && root.trim().length > 0 && !over

  function toggle(id: string) {
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))
  }

  async function upload(file: File) {
    setUploading(true)
    setNote(null)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      const body = await res.json()
      if (!res.ok) {
        setNote(body.message ?? 'That upload did not work.')
        return
      }
      setImageUrl(body.url)
    } catch {
      setNote('That upload did not work.')
    } finally {
      setUploading(false)
    }
  }

  async function adapt() {
    if (selected.length < 2) return
    setAdapting(true)
    setAdaptNote(null)
    try {
      let brief: unknown
      try {
        const raw = localStorage.getItem('gr-brief')
        if (raw) brief = JSON.parse(raw)
      } catch {
        /* the brief is optional here */
      }
      const res = await fetch('/api/adapt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: root.trim(),
          channels: selected.map((c) => ({ id: c.id, service: c.service })),
          brief,
        }),
      })
      const body = await res.json()
      const next: Record<string, string> = {}
      for (const a of body.adapted ?? []) next[a.channelId] = a.text
      setAdapted(next)
      setAdaptNote(
        body.degraded
          ? 'The model was unavailable, so these are trimmed to fit rather than rewritten.'
          : 'Each channel now has its own version. Edit any of them below.',
      )
    } catch {
      setAdaptNote('That did not work. The same text will be used on every channel.')
    } finally {
      setAdapting(false)
    }
  }

  function save() {
    const dueAt = new Date(when).toISOString()
    const drafts: Draft[] = selected.map((c) => {
      const text = (adapted[c.id] ?? root).trim()
      return {
        id: `manual-${c.id}-${Date.now()}`,
        channelId: c.id,
        service: c.service,
        channelName: c.name,
        dueAt,
        text,
        pillar: pillar as Draft['pillar'],
        limit: fallbackLimit(c.service),
        chars: text.length,
        source: 'manual',
        imageUrl: imageUrl || undefined,
        thread: THREADABLE.has(c.service) && segments.length > 1 ? segments.map((s) => s.trim()) : undefined,
      }
    })
    onSave(drafts)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Write a post"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,.6)',
        display: 'grid',
        placeItems: 'center',
        padding: 24,
        zIndex: 60,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(1120px, 100%)',
          maxHeight: '92svh',
          background: 'var(--surface)',
          borderRadius: 18,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          animation: 'pop 180ms ease both',
        }}
      >
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '16px 20px',
            borderBottom: '1px solid var(--line)',
          }}
        >
          <h2 style={{ fontSize: 15, fontWeight: 600 }}>Write a post</h2>
          <button
            onClick={onClose}
            aria-label="Close"
            style={{ marginLeft: 'auto', background: 'none', border: 0, color: 'var(--ink-subtle)', fontSize: 20, lineHeight: 1 }}
          >
            ×
          </button>
        </header>

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 380px', overflow: 'hidden', flex: 1 }}>
          <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 14, overflowY: 'auto' }}>
          {/* channels */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {channels.map((c) => {
              const on = picked.includes(c.id)
              return (
                <button
                  key={c.id}
                  onClick={() => toggle(c.id)}
                  aria-pressed={on}
                  title={c.name}
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 12,
                    display: 'grid',
                    placeItems: 'center',
                    background: on ? 'var(--surface-2)' : 'transparent',
                    border: on ? '1px solid var(--accent)' : '1px solid var(--line)',
                    opacity: on ? 1 : 0.55,
                    transition: 'opacity 120ms ease, border-color 120ms ease',
                  }}
                >
                  <PlatformIcon service={c.service} size={17} />
                </button>
              )
            })}
            <span style={{ fontSize: 12, color: 'var(--ink-subtle)', marginLeft: 4 }}>
              {selected.length === 0
                ? 'Pick a channel'
                : selected.length === 1
                  ? selected[0].name
                  : `${selected.length} channels — one post each`}
            </span>
          </div>

          {/* segments */}
          {segments.map((seg, i) => (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {i > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--ink-subtle)' }}>
                    Reply {i}
                  </span>
                  <button
                    onClick={() => setSegments((s) => s.filter((_, idx) => idx !== i))}
                    style={{ background: 'none', border: 0, color: 'var(--ink-subtle)', fontSize: 11, fontWeight: 600, padding: 0 }}
                  >
                    Remove
                  </button>
                </div>
              )}
              <textarea
                value={seg}
                onChange={(e) => setSegments((s) => s.map((x, idx) => (idx === i ? e.target.value : x)))}
                rows={i === 0 ? 6 : 3}
                placeholder={i === 0 ? 'What do you want to say?' : 'Next post in the thread…'}
                aria-label={i === 0 ? 'Post text' : `Thread reply ${i}`}
                style={{
                  fontFamily: 'var(--font-prose)',
                  fontSize: 15,
                  lineHeight: 1.55,
                  background: 'var(--surface-2)',
                  color: 'var(--ink)',
                  border: '1px solid var(--line)',
                  borderRadius: 10,
                  padding: '12px 14px',
                  resize: 'vertical',
                  width: '100%',
                  outline: 'none',
                }}
              />
            </div>
          ))}

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            {threadable && (
              <button
                className="btn-ghost"
                onClick={() => setSegments((s) => [...s, ''])}
                style={{ fontSize: 12.5, padding: '7px 13px' }}
              >
                + Add to thread
              </button>
            )}
            <span
              style={{
                marginLeft: 'auto',
                fontSize: 11.5,
                fontVariantNumeric: 'tabular-nums',
                color: over ? 'var(--stop)' : 'var(--ink-subtle)',
              }}
            >
              {root.length}
              {tightest.limit ? ` / ${tightest.limit}` : ''}
              {tightest.label ? ` · ${tightest.label}` : ''}
            </span>
          </div>

          {/* image */}
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <label
              style={{
                fontSize: 12.5,
                fontWeight: 600,
                color: 'var(--ink)',
                background: 'var(--surface-2)',
                border: '1px solid var(--line)',
                borderRadius: 100,
                padding: '8px 14px',
                cursor: 'pointer',
              }}
            >
              {uploading ? 'Uploading…' : imageUrl ? 'Replace image' : 'Add an image'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) upload(f)
                }}
              />
            </label>
            <input
              value={urlDraft}
              onChange={(e) => setUrlDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && urlDraft.trim()) setImageUrl(urlDraft.trim())
              }}
              placeholder="or paste an image URL"
              style={{
                flex: 1,
                minWidth: 160,
                background: 'var(--surface-2)',
                border: '1px solid var(--line)',
                borderRadius: 100,
                padding: '8px 14px',
                fontSize: 12.5,
                color: 'var(--ink)',
                outline: 'none',
              }}
            />
            {imageUrl && (
              <button
                onClick={() => setImageUrl('')}
                style={{ background: 'none', border: 0, color: 'var(--ink-subtle)', fontSize: 11.5, fontWeight: 600 }}
              >
                Remove
              </button>
            )}
          </div>

          {imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageUrl} alt="" style={{ maxHeight: 160, borderRadius: 10, objectFit: 'cover' }} />
          )}

          {note && <div style={{ fontSize: 11.5, color: 'var(--stop)', lineHeight: 1.5 }}>{note}</div>}

          {/* adapting — only offered when there is more than one channel, because
              one channel has nothing to adapt to */}
          {selected.length > 1 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button
                className="btn-ghost"
                onClick={adapt}
                disabled={adapting || !root.trim()}
                style={{ alignSelf: 'flex-start', fontSize: 12.5, padding: '7px 13px', opacity: !root.trim() ? 0.5 : 1 }}
              >
                {adapting ? 'Adapting…' : 'Adapt for each channel'}
              </button>
              {adaptNote && (
                <div style={{ fontSize: 11.5, color: 'var(--ink-subtle)', lineHeight: 1.5 }}>{adaptNote}</div>
              )}
              {Object.keys(adapted).length > 0 &&
                selected.map((c) => (
                  <div key={c.id} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div
                      style={{
                        fontSize: 10.5,
                        fontWeight: 700,
                        letterSpacing: '.08em',
                        textTransform: 'uppercase',
                        color: 'var(--ink-subtle)',
                      }}
                    >
                      {platform(c.service).label} · {(adapted[c.id] ?? '').length}/{fallbackLimit(c.service)}
                    </div>
                    <div
                      style={{
                        fontSize: 13,
                        lineHeight: 1.5,
                        color: 'var(--ink-muted)',
                        background: 'var(--surface-2)',
                        borderRadius: 8,
                        padding: '9px 11px',
                        whiteSpace: 'pre-wrap',
                      }}
                    >
                      {adapted[c.id]}
                    </div>
                  </div>
                ))}
            </div>
          )}

          {/* which job this post does */}
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12.5, color: 'var(--ink-muted)' }}>
            <span style={{ fontWeight: 600, color: 'var(--ink-subtle)' }}>Pillar</span>
            <select
              value={pillar}
              onChange={(e) => setPillar(e.target.value)}
              style={{
                background: 'var(--surface-2)',
                border: '1px solid var(--line)',
                borderRadius: 8,
                padding: '7px 10px',
                fontSize: 12.5,
                color: 'var(--ink)',
                outline: 'none',
              }}
            >
              {pillarChoices.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
          {/* when */}
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12.5, color: 'var(--ink-muted)' }}>
            <span style={{ fontWeight: 600, color: 'var(--ink-subtle)' }}>When</span>
            <input
              type="datetime-local"
              value={when}
              onChange={(e) => setWhen(e.target.value)}
              style={{
                background: 'var(--surface-2)',
                border: '1px solid var(--line)',
                borderRadius: 8,
                padding: '7px 10px',
                fontSize: 12.5,
                color: 'var(--ink)',
                outline: 'none',
                colorScheme: 'dark',
              }}
            />
            {channelClock && (
              <span style={{ fontSize: 11.5, color: 'var(--ink-subtle)' }}>
                {channelClock} in {channelTz.replace(/_/g, ' ')}
              </span>
            )}
          </label>
        </div>

          <aside
            style={{
              borderLeft: '1px solid var(--line)',
              padding: '18px 16px',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              background: 'var(--ground)',
            }}
          >
            <div
              style={{
                fontSize: 10.5,
                fontWeight: 700,
                letterSpacing: '.08em',
                textTransform: 'uppercase',
                color: 'var(--ink-subtle)',
              }}
            >
              Live preview
            </div>

            {selected.length === 0 && (
              <p style={{ fontSize: 12.5, color: 'var(--ink-subtle)', lineHeight: 1.55 }}>
                Pick a channel and the post appears here as that network will render it.
              </p>
            )}

            {selected.map((c) => (
              <div key={c.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {selected.length > 1 && (
                  <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--ink-subtle)' }}>
                    {platform(c.service).label}
                  </div>
                )}
                <PostPreview
                  service={c.service}
                  channelName={c.name}
                  text={(adapted[c.id] ?? root) || ' '}
                  imageUrl={imageUrl || undefined}
                  dueAt={new Date(when).toISOString()}
                  timeZone={c.timezone}
                />
              </div>
            ))}
          </aside>
        </div>
        <footer
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '14px 20px',
            borderTop: '1px solid var(--line)',
          }}
        >
          <span style={{ fontSize: 11.5, color: 'var(--ink-subtle)' }}>
            {picked.length === 0
              ? 'Pick at least one channel'
              : over
                ? `Over by ${root.length - tightest.limit} characters on ${tightest.label}`
                : `Adds ${picked.length} ${picked.length === 1 ? 'post' : 'posts'} to the week`}
          </span>
          <button
            className="btn"
            onClick={save}
            disabled={!canSave}
            style={{ marginLeft: 'auto', opacity: canSave ? 1 : 0.45, cursor: canSave ? 'pointer' : 'not-allowed' }}
          >
            Add to the week
          </button>
        </footer>
      </div>

      <style>{`@keyframes pop { from { opacity: 0; transform: translateY(6px) scale(.995) } to { opacity: 1; transform: none } }`}</style>
    </div>
  )
}

function toLocalInput(d: Date) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
