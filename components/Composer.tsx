'use client'

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import PlatformIcon from './PlatformIcon'
import PostPreview from './PostPreview'
import { fallbackLimit, platform } from '@/lib/platforms'
import { isVideoUrl } from '@/lib/media-kind'
import type { Channel } from '@/lib/buffer'
import { readBrand } from '@/lib/client-store'
import { pillarsFor } from '@/lib/seed'
import type { Draft } from './Preflight'

/** Networks where a thread is a real thing rather than a made-up concept. */
const THREADABLE = new Set(['twitter', 'x', 'threads', 'bluesky', 'mastodon'])

type MediaCheck = { ok: boolean; message: string } | null
type AdaptStatus = { tone: 'ok' | 'wait' | 'stop'; message: string } | null

/**
 * Gestalt manual post Composer modal/sheet.
 *
 * Uses a native modal `<dialog>` for focus containment, top-layer stacking,
 * `Esc` dismissal, and scroll containment (`overscroll-behavior: contain`).
 */
export default function Composer({
  channels,
  defaultDate,
  initialDraft,
  onClose,
  onSave,
}: {
  channels: Channel[]
  defaultDate: Date
  /** When supplied, edits this existing draft in place rather than creating a new post. */
  initialDraft?: Draft
  onClose: () => void
  onSave: (drafts: Draft[]) => void
}) {
  const editing = Boolean(initialDraft)
  const [picked, setPicked] = useState<string[]>(() =>
    initialDraft ? [initialDraft.channelId] : channels[0] ? [channels[0].id] : [],
  )
  const [segments, setSegments] = useState<string[]>(() =>
    initialDraft ? (initialDraft.thread?.length ? [...initialDraft.thread] : [initialDraft.text]) : [''],
  )
  const [imageUrl, setImageUrl] = useState(() => initialDraft?.imageUrl ?? '')
  const [urlDraft, setUrlDraft] = useState('')
  const [uploading, setUploading] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const [media, setMedia] = useState<MediaCheck>(null)
  const [checkingMedia, setCheckingMedia] = useState(false)
  const [when, setWhen] = useState(() =>
    toLocalInput(initialDraft ? validDateOrFallback(initialDraft.dueAt, defaultDate) : defaultDate),
  )
  const [adapted, setAdapted] = useState<Record<string, string>>({})
  const [adapting, setAdapting] = useState(false)
  const [adaptStatus, setAdaptStatus] = useState<AdaptStatus>(null)

  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  // Open native modal on mount + Safari fallback for light dismiss (`closedby="any"`).
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (!dialog.open) {
      try {
        dialog.showModal()
      } catch {
        /* ignore if detached */
      }
    }
    if ('closedBy' in HTMLDialogElement.prototype) return

    let pressedOutside = false
    const outside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect()
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
    }
    const onDown = (e: PointerEvent) => {
      pressedOutside = outside(e)
    }
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && outside(e)) onClose()
      pressedOutside = false
    }
    dialog.addEventListener('pointerdown', onDown)
    dialog.addEventListener('pointerup', onUp)
    return () => {
      dialog.removeEventListener('pointerdown', onDown)
      dialog.removeEventListener('pointerup', onUp)
    }
  }, [onClose])

  // Reachability check whenever a media URL is attached.
  useEffect(() => {
    if (!imageUrl) {
      setMedia(null)
      setCheckingMedia(false)
      return
    }
    let cancelled = false
    setCheckingMedia(true)
    fetch(`/api/media-check?url=${encodeURIComponent(imageUrl)}`)
      .then((r) => r.json())
      .then((b) => !cancelled && setMedia(b))
      .catch(() => !cancelled && setMedia({ ok: false, message: 'Could not check that URL.' }))
      .finally(() => !cancelled && setCheckingMedia(false))
    return () => {
      cancelled = true
    }
  }, [imageUrl])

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

  const pillarChoices = useMemo(() => {
    try {
      const b = readBrand()
      return pillarsFor(b?.accountType ?? 'personal')
    } catch {
      return pillarsFor('personal')
    }
  }, [])
  const [pillar, setPillar] = useState<string>(() =>
    initialDraft?.pillar || (pillarChoices.includes('Opinion') ? 'Opinion' : (pillarChoices[0] ?? 'Opinion')),
  )

  const selected = channels.filter((c) => picked.includes(c.id))
  const threadable = selected.some((c) => THREADABLE.has(c.service))
  const root = segments[0] ?? ''

  const tightest = useMemo(() => {
    if (selected.length === 0) return { limit: 0, label: '' }
    return selected
      .map((c) => ({ limit: fallbackLimit(c.service), label: platform(c.service).label }))
      .sort((a, b) => a.limit - b.limit)[0]
  }, [selected])

  const over = tightest.limit > 0 && root.length > tightest.limit
  const canSave = picked.length > 0 && root.trim().length > 0 && !over

  const previewDueAt = useMemo(() => {
    const d = new Date(when)
    return Number.isNaN(d.getTime()) ? defaultDate.toISOString() : d.toISOString()
  }, [when, defaultDate])

  function toggle(id: string) {
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))
  }

  function applyUrl(raw: string) {
    const v = raw.trim()
    if (!v) return
    setNote(null)
    setImageUrl(v)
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
    setAdaptStatus(null)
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
      const body = (await res.json().catch(() => ({}))) as {
        adapted?: Array<{ channelId?: string; text?: string }>
        degraded?: boolean
        error?: string
      }
      if (!res.ok || !Array.isArray(body.adapted) || body.adapted.length === 0) {
        setAdaptStatus({
          tone: 'stop',
          message: body.error || 'Adaptation failed. The original text will be used on each channel.',
        })
        return
      }
      const next: Record<string, string> = {}
      let count = 0
      for (const a of body.adapted) {
        if (a.channelId && typeof a.text === 'string' && a.text.trim()) {
          next[a.channelId] = a.text.trim()
          count += 1
        }
      }
      if (count === 0) {
        setAdaptStatus({
          tone: 'stop',
          message: 'No adapted versions were returned. Try again.',
        })
        return
      }
      setAdapted(next)
      setAdaptStatus(
        body.degraded
          ? { tone: 'wait', message: 'AI was unavailable, so these are trimmed to fit rather than rewritten.' }
          : { tone: 'ok', message: 'Each channel now has its own version. Edit any of them below.' },
      )
    } catch {
      setAdaptStatus({
        tone: 'stop',
        message: 'That did not work. The same text will be used on every channel.',
      })
    } finally {
      setAdapting(false)
    }
  }

  function save() {
    const base = Date.now()
    const hasOriginalChannel = initialDraft ? selected.some((c) => c.id === initialDraft.channelId) : false
    const drafts: Draft[] = selected.map((c, idx) => {
      const text = (adapted[c.id] ?? root).trim()
      const isOriginal = Boolean(
        initialDraft && (c.id === initialDraft.channelId || (!hasOriginalChannel && idx === 0)),
      )
      return {
        ...(isOriginal && initialDraft ? initialDraft : {}),
        id: isOriginal && initialDraft ? initialDraft.id : `manual-${c.id}-${base}-${idx}`,
        channelId: c.id,
        service: c.service,
        channelName: c.name,
        dueAt: previewDueAt,
        text,
        pillar,
        limit: isOriginal && initialDraft ? initialDraft.limit || fallbackLimit(c.service) : fallbackLimit(c.service),
        chars: text.length,
        source: isOriginal && initialDraft ? initialDraft.source : 'manual',
        imageUrl: imageUrl || undefined,
        thread: THREADABLE.has(c.service) && segments.length > 1 ? segments.map((s) => s.trim()) : undefined,
      }
    })
    onSave(drafts)
  }

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClose={onClose}
      className="gr-composer-dialog"
      style={{
        width: 'min(1080px, calc(100vw - 32px))',
        maxWidth: 'calc(100vw - 32px)',
        maxHeight: 'min(88svh, 860px)',
        margin: 'auto',
        padding: 0,
        border: 0,
        borderRadius: 'var(--gr-r-panel)',
        background: 'var(--surface)',
        boxShadow: 'inset 0 0 0 1px var(--line), inset 0 1px 0 var(--gr-hi), var(--gr-float-shadow)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '16px 20px',
          borderBottom: '1px solid var(--line)',
          flex: '0 0 auto',
        }}
      >
        <h1 id={titleId} style={{ fontSize: 16, fontWeight: 500, letterSpacing: '-0.015em', color: 'var(--ink)' }}>
          {editing ? 'Edit post' : 'Write a post'}
        </h1>
        <button
          type="button"
          className="gr-composer-close"
          onClick={onClose}
          aria-label="Close"
          style={{
            marginLeft: 'auto',
            width: 32,
            height: 32,
            borderRadius: 'var(--gr-r-ctl)',
            border: 0,
            background: 'var(--gr-lift-2)',
            boxShadow: 'inset 0 0 0 1px var(--line)',
            color: 'var(--ink-muted)',
            fontSize: 18,
            lineHeight: 1,
            display: 'grid',
            placeItems: 'center',
          }}
        >
          ×
        </button>
      </header>

      <div className="gr-composer-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 370px', flex: 1, minHeight: 0, overflow: 'hidden' }}>
        {/* Left: editor controls */}
        <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 14, overflowY: 'auto', minHeight: 0, minWidth: 0 }}>
          {/* Channels */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {channels.map((c) => {
              const on = picked.includes(c.id)
              return (
                <button
                  key={c.id}
                  type="button"
                  className="gr-composer-chip"
                  onClick={() => toggle(c.id)}
                  aria-pressed={on}
                  title={`${platform(c.service).label} · ${c.name}`}
                  style={{
                    height: 38,
                    padding: '0 12px',
                    borderRadius: 'var(--gr-r-ctl)',
                    border: 0,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    background: on ? 'var(--gr-lift-3)' : 'var(--gr-lift-1)',
                    boxShadow: on
                      ? 'inset 0 0 0 1px var(--line-2), inset 0 1px 0 var(--gr-hi)'
                      : 'inset 0 0 0 1px var(--line)',
                    color: on ? 'var(--ink)' : 'var(--ink-muted)',
                    opacity: on ? 1 : 0.72,
                    fontSize: 13,
                    fontWeight: 500,
                  }}
                >
                  <PlatformIcon service={c.service} size={15} />
                  <span>{platform(c.service).label}</span>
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

          {/* Segments / Thread */}
          {segments.map((seg, i) => (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {i > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--ink-muted)' }}>
                    Reply {i}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSegments((s) => s.filter((_, idx) => idx !== i))}
                    style={{ background: 'none', border: 0, color: 'var(--ink-subtle)', fontSize: 12, fontWeight: 500, padding: 0 }}
                  >
                    Remove
                  </button>
                </div>
              )}
              <textarea
                autoFocus={i === 0}
                className="gr-input"
                value={seg}
                onChange={(e) => setSegments((s) => s.map((x, idx) => (idx === i ? e.target.value : x)))}
                rows={i === 0 ? 6 : 3}
                placeholder={i === 0 ? 'What do you want to say?' : 'Next post in the thread…'}
                aria-label={i === 0 ? 'Post text' : `Thread reply ${i}`}
                style={{
                  fontFamily: 'var(--font-prose)',
                  fontSize: 15,
                  lineHeight: 1.55,
                  resize: 'vertical',
                  padding: '12px 14px',
                }}
              />
            </div>
          ))}

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            {threadable && (
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setSegments((s) => [...s, ''])}
                style={{ height: 34, padding: '0 12px', fontSize: 12.5 }}
              >
                + Add to thread
              </button>
            )}
            <span
              style={{
                marginLeft: 'auto',
                fontSize: 12,
                fontVariantNumeric: 'tabular-nums',
                color: over ? 'var(--stop)' : 'var(--ink-subtle)',
              }}
            >
              {root.length.toLocaleString()}
              {tightest.limit ? ` / ${tightest.limit.toLocaleString()}` : ''}
              {tightest.label ? ` · ${tightest.label}` : ''}
            </span>
          </div>

          {/* Media Upload / URL / Reachability Check */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <label
                className="btn-ghost"
                style={{
                  height: 36,
                  padding: '0 12px',
                  fontSize: 12.5,
                  cursor: 'pointer',
                }}
              >
                {uploading ? 'Uploading…' : imageUrl ? 'Replace media' : 'Upload image or video'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/quicktime,video/webm"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) upload(f)
                  }}
                />
              </label>
              <input
                className="gr-input"
                value={urlDraft}
                onChange={(e) => setUrlDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && urlDraft.trim()) {
                    e.preventDefault()
                    applyUrl(urlDraft)
                  }
                }}
                placeholder="or paste an image / video URL"
                aria-label="Media URL"
                style={{ flex: 1, minWidth: 160, height: 36, padding: '0 12px', fontSize: 12.5 }}
              />
              <button
                type="button"
                className="btn-ghost"
                disabled={!urlDraft.trim()}
                onClick={() => applyUrl(urlDraft)}
                style={{
                  height: 36,
                  padding: '0 12px',
                  fontSize: 12.5,
                  opacity: urlDraft.trim() ? 1 : 0.45,
                }}
              >
                Add
              </button>
              {imageUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setImageUrl('')
                    setMedia(null)
                  }}
                  style={{ background: 'none', border: 0, color: 'var(--ink-subtle)', fontSize: 12, fontWeight: 500, padding: '0 4px' }}
                >
                  Remove
                </button>
              )}
            </div>

            {imageUrl && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {isVideoUrl(imageUrl) ? (
                  <video
                    src={imageUrl}
                    controls
                    muted
                    playsInline
                    style={{
                      maxHeight: 160,
                      width: '100%',
                      objectFit: 'cover',
                      borderRadius: 'var(--gr-r-in)',
                      boxShadow: 'inset 0 0 0 1px var(--line)',
                    }}
                  />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={imageUrl}
                    alt=""
                    style={{
                      maxHeight: 160,
                      width: '100%',
                      objectFit: 'cover',
                      borderRadius: 'var(--gr-r-in)',
                      boxShadow: 'inset 0 0 0 1px var(--line)',
                    }}
                  />
                )}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {checkingMedia ? (
                    <span className="gr-chip" data-tone="wait">
                      Checking media reachability…
                    </span>
                  ) : media ? (
                    <span className="gr-chip" data-tone={media.ok ? 'ok' : 'stop'}>
                      {media.message}
                    </span>
                  ) : null}
                </div>
              </div>
            )}

            {note && <div style={{ fontSize: 12, color: 'var(--stop)', lineHeight: 1.5 }}>{note}</div>}
          </div>

          {/* Multi-channel Adaptation */}
          {selected.length > 1 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button
                type="button"
                className="btn-ghost"
                onClick={adapt}
                disabled={adapting || !root.trim()}
                style={{
                  alignSelf: 'flex-start',
                  height: 34,
                  padding: '0 12px',
                  fontSize: 12.5,
                  opacity: !root.trim() ? 0.5 : 1,
                }}
              >
                {adapting ? 'Adapting…' : 'Adapt for each channel'}
              </button>
              {adaptStatus && (
                <div className="gr-chip" data-tone={adaptStatus.tone} style={{ width: '100%', height: 'auto', padding: '7px 10px', whiteSpace: 'normal', lineHeight: 1.4 }}>
                  {adaptStatus.message}
                </div>
              )}
              {Object.keys(adapted).length > 0 &&
                selected.map((c) => {
                  const val = adapted[c.id] ?? ''
                  const lim = fallbackLimit(c.service)
                  return (
                    <div key={c.id} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--ink-muted)' }}>
                        <span style={{ fontWeight: 600 }}>{platform(c.service).label}</span>
                        <span style={{ fontVariantNumeric: 'tabular-nums', color: val.length > lim ? 'var(--stop)' : 'var(--ink-subtle)' }}>
                          {val.length.toLocaleString()} / {lim.toLocaleString()}
                        </span>
                      </div>
                      <textarea
                        className="gr-input"
                        rows={3}
                        value={val}
                        onChange={(e) => setAdapted((m) => ({ ...m, [c.id]: e.target.value }))}
                        aria-label={`${platform(c.service).label} adapted copy`}
                        style={{ fontSize: 13.5, lineHeight: 1.5, resize: 'vertical' }}
                      />
                    </div>
                  )
                })}
            </div>
          )}

          {/* Pillar & Schedule Time */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', paddingTop: 4 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: 'var(--ink-muted)' }}>
              <span style={{ fontWeight: 500, color: 'var(--ink-subtle)' }}>Pillar</span>
              <select
                className="gr-input"
                value={pillar}
                onChange={(e) => setPillar(e.target.value)}
                style={{ width: 'auto', height: 36, padding: '0 10px', fontSize: 12.5 }}
              >
                {pillarChoices.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: 'var(--ink-muted)', flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 500, color: 'var(--ink-subtle)' }}>When</span>
              <input
                className="gr-input"
                type="datetime-local"
                value={when}
                onChange={(e) => setWhen(e.target.value)}
                style={{ width: 'auto', height: 36, padding: '0 10px', fontSize: 12.5 }}
              />
              {channelClock && (
                <span style={{ fontSize: 12, color: 'var(--ink-subtle)' }}>
                  {channelClock} in {channelTz.replace(/_/g, ' ')}
                </span>
              )}
            </label>
          </div>
        </div>

        {/* Right: Live preview */}
        <aside
          style={{
            borderLeft: '1px solid var(--line)',
            padding: '18px 16px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
            background: 'var(--ground)',
            minHeight: 0,
          }}
        >
          <div style={{ fontSize: 11.5, fontWeight: 600, letterSpacing: '0.03em', color: 'var(--ink-subtle)' }}>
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
                <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--ink-muted)' }}>
                  {platform(c.service).label}
                </div>
              )}
              <PostPreview
                expandable
                service={c.service}
                channelName={c.name}
                text={(adapted[c.id] ?? root) || ' '}
                imageUrl={imageUrl || undefined}
                dueAt={previewDueAt}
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
          padding: '12px 20px',
          borderTop: '1px solid var(--line)',
          flex: '0 0 auto',
        }}
      >
        <span style={{ fontSize: 12, color: over ? 'var(--stop)' : 'var(--ink-subtle)' }}>
          {picked.length === 0
            ? 'Pick at least one channel'
            : over
              ? `Over by ${root.length - tightest.limit} characters on ${tightest.label}`
              : editing && picked.length === 1
                ? 'Updates this post in the week'
                : `Adds ${picked.length} ${picked.length === 1 ? 'post' : 'posts'} to the week`}
        </span>
        <button
          type="button"
          className="btn"
          onClick={save}
          disabled={!canSave}
          style={{
            marginLeft: 'auto',
            height: 40,
            padding: '0 16px',
            borderRadius: 'var(--gr-r-ctl)',
            opacity: canSave ? 1 : 0.45,
            cursor: canSave ? 'pointer' : 'not-allowed',
          }}
        >
          {editing ? 'Save changes' : 'Add to the week'}
        </button>
      </footer>

      <style>{`
        .gr-composer-dialog {
          opacity: 0;
          transform: scale(0.97) translateY(8px);
          transition:
            opacity 160ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1)),
            transform 160ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1)),
            display 160ms allow-discrete,
            overlay 160ms allow-discrete;
        }
        .gr-composer-dialog[open] {
          opacity: 1;
          transform: scale(1) translateY(0);
          transition:
            opacity 240ms var(--ease-emil-drawer, cubic-bezier(0.32, 0.72, 0, 1)),
            transform 240ms var(--ease-emil-drawer, cubic-bezier(0.32, 0.72, 0, 1)),
            display 240ms allow-discrete,
            overlay 240ms allow-discrete;
        }
        @starting-style {
          .gr-composer-dialog[open] {
            opacity: 0;
            transform: scale(0.97) translateY(8px);
          }
        }
        .gr-composer-dialog::backdrop {
          opacity: 0;
          transition:
            opacity 160ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1)),
            display 160ms allow-discrete,
            overlay 160ms allow-discrete;
        }
        .gr-composer-dialog[open]::backdrop {
          opacity: 1;
          transition:
            opacity 240ms var(--ease-emil-drawer, cubic-bezier(0.32, 0.72, 0, 1)),
            display 240ms allow-discrete,
            overlay 240ms allow-discrete;
        }
        @starting-style {
          .gr-composer-dialog[open]::backdrop {
            opacity: 0;
          }
        }
        .gr-composer-chip {
          transition:
            opacity 140ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1)),
            background-color 140ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1)),
            box-shadow 140ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1)),
            color 140ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1)),
            transform 140ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1));
        }
        .gr-composer-close,
        .gr-composer-dialog .btn,
        .gr-composer-dialog .btn-ghost {
          transition:
            background-color 150ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1)),
            color 150ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1)),
            opacity 140ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1)),
            box-shadow 150ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1)),
            transform 140ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1));
        }
        .gr-composer-chip:active,
        .gr-composer-close:active,
        .gr-composer-dialog .btn:not(:disabled):active,
        .gr-composer-dialog .btn-ghost:not(:disabled):active {
          transform: scale(0.97);
        }
        @media (prefers-reduced-motion: reduce) {
          .gr-composer-dialog,
          .gr-composer-dialog[open] {
            transform: none;
          }
          @starting-style {
            .gr-composer-dialog[open] {
              opacity: 0;
              transform: none;
            }
          }
        }
        @media (max-width: 820px) {
          .gr-composer-grid {
            grid-template-columns: minmax(0, 1fr) !important;
            overflow-y: auto !important;
          }
        }
      `}</style>
    </dialog>
  )
}

function validDateOrFallback(iso: string, fallback: Date): Date {
  const parsed = new Date(iso)
  return Number.isNaN(parsed.getTime()) ? fallback : parsed
}

function toLocalInput(d: Date) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
