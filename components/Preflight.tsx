'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import PostPreview from './PostPreview'
import PlatformIcon from './PlatformIcon'
import { fallbackLimit, platform } from '@/lib/platforms'
import type { Channel } from '@/lib/buffer'

export type Draft = {
  id: string
  channelId: string
  service: string
  channelName: string
  dueAt: string
  text: string
  pillar: string
  limit: number
  chars: number
  /** `manual` means a person wrote it; the AI never touched it. */
  source: 'ai' | 'template' | 'manual'
  imageUrl?: string
  /** Root first, then replies. Only for networks that have threads. */
  thread?: string[]
}

type MediaCheck = { ok: boolean; message: string } | null

/**
 * Preflight is one post on one channel.
 *
 * There is no cross-channel preview here on purpose: a draft already belongs to a
 * channel, so showing it as four networks at once asks a question nobody has. What
 * the writer needs is the real thing, updating as they type, plus the checks that
 * decide whether it can go.
 */
export default function Preflight({
  draft,
  channels,
  queued,
  atLimit,
  notes,
  focusNote = false,
  onClose,
  onSend,
  sendLabel = 'Send to review',
  /** Where this post already is. A sent post is not a draft waiting to be sent. */
  postState,
  onUpdate,
  onAddVariant,
}: {
  draft: Draft
  channels: Channel[]
  queued: Array<{ channelId: string; text: string }>
  atLimit: Record<string, boolean>
  /** Notes the client left on this post through the shared link. */
  notes?: Array<{ id: string; authorName: string; text: string; createdAt: string }>
  /** Opened from a notification: bring the client's note into view and mark it. */
  focusNote?: boolean
  onClose: () => void
  onSend: (draft: Draft) => void
  /** What the send button says. A personal account schedules; a client account sends for review. */
  sendLabel?: string
  /**
   * Already sent, or already cleared. The button used to stay lit and only say "already
   * sent" after a click, which reads as "this will send it again".
   */
  postState?: 'in-review' | 'cleared'
  /** Writes an edit back to the week as it happens, so closing the dialog does not
   *  throw the edit away. Adding an image used to be lost the moment you left. */
  onUpdate?: (patch: Partial<Draft>) => void
  /** Turns an adapted version into its own post, at the same day and time. Adapting
   *  used to produce something you could only look at; the whole point is that the
   *  other versions can join the week. */
  onAddVariant?: (variant: Draft) => void
}) {
  const [text, setText] = useState(draft.text)
  const [imageUrl, setImageUrl] = useState(draft.imageUrl ?? '')
  const [urlDraft, setUrlDraft] = useState('')
  const [uploading, setUploading] = useState(false)
  const [uploadNote, setUploadNote] = useState<string | null>(null)
  const [media, setMedia] = useState<MediaCheck>(null)
  const [checking, setChecking] = useState(false)
  const [ideas, setIdeas] = useState<string[]>([])
  const [ideasLoading, setIdeasLoading] = useState(false)
  const [skipImage, setSkipImage] = useState(false)

  // The other channels this account has. A post lives on one channel, so "will this
  // work elsewhere" is a question the preflight has to answer by writing the other
  // versions — not by reporting that the text does not fit.
  const otherChannels = channels.filter((c) => c.id !== draft.channelId)
  const [adapted, setAdapted] = useState<Record<string, string> | null>(null)
  const [adapting, setAdapting] = useState(false)
  const notesRef = useRef<HTMLDivElement>(null)

  // Arriving from a notification, the post scrolls to the note instead of leaving the
  // reader to find it in a column they have never seen.
  useEffect(() => {
    if (!focusNote) return
    const timer = window.setTimeout(() => {
      notesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 120)
    return () => window.clearTimeout(timer)
  }, [focusNote])
  const [adaptNote, setAdaptNote] = useState<string | null>(null)
  const [addedVariants, setAddedVariants] = useState<Record<string, boolean>>({})
  const variantDay = useMemo(() => {
    const d = new Date(draft.dueAt)
    return Number.isNaN(d.getTime())
      ? 'the week'
      : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' })
  }, [draft.dueAt])

  async function adaptElsewhere() {
    if (otherChannels.length === 0) return
    setAdapting(true)
    setAdaptNote(null)
    try {
      let brief: unknown
      try {
        const raw = localStorage.getItem('gr-brief')
        if (raw) brief = JSON.parse(raw)
      } catch {
        /* the brief is optional */
      }
      const res = await fetch('/api/adapt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          channels: otherChannels.map((c) => ({ id: c.id, service: c.service })),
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
          : 'Rewritten for each channel. Same facts, different sentences.',
      )
    } catch {
      setAdaptNote('That did not work. Try again in a moment.')
    } finally {
      setAdapting(false)
    }
  }
  const askedIdeas = useRef(false)

  const channel = channels.find((c) => c.id === draft.channelId)
  const limit = draft.limit || fallbackLimit(draft.service)
  const chars = text.length
  const over = chars - limit
  const pct = Math.min(100, (chars / limit) * 100)

  const duplicate = useMemo(
    () => queued.some((q) => q.channelId === draft.channelId && q.text.trim() === text.trim()),
    [queued, draft.channelId, text],
  )
  // At limit: the channel has reached its daily posting cap.
  const capped = atLimit[draft.channelId] === true

  const mediaBlocked = Boolean(imageUrl) && media !== null && media.ok === false

  // A post that still needs an image cannot be cleared by accident. It can still be
  // sent without one, but that is a decision the writer makes on purpose — otherwise
  // "cleared" ends up meaning "cleared except for the thing it still needs".
  const needsImage = draft.source === 'ai' && !imageUrl && !skipImage
  const blocked = over > 0 || duplicate || capped || mediaBlocked || needsImage

  // Reachability, the moment an image is attached.
  useEffect(() => {
    if (!imageUrl) {
      setMedia(null)
      return
    }
    let cancelled = false
    setChecking(true)
    fetch(`/api/media-check?url=${encodeURIComponent(imageUrl)}`)
      .then((r) => r.json())
      .then((b) => !cancelled && setMedia(b))
      .catch(() => !cancelled && setMedia({ ok: false, message: 'Could not check that URL.' }))
      .finally(() => !cancelled && setChecking(false))
    return () => {
      cancelled = true
    }
  }, [imageUrl])

  // Concrete shot ideas, once, when there is no image yet.
  useEffect(() => {
    if (imageUrl || askedIdeas.current) return
    askedIdeas.current = true
    setIdeasLoading(true)
    fetch('/api/visuals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: draft.text, service: draft.service }),
    })
      .then((r) => r.json())
      .then((b) => setIdeas(Array.isArray(b.ideas) ? b.ideas : []))
      .catch(() => setIdeas([]))
      .finally(() => setIdeasLoading(false))
  }, [imageUrl, draft.text, draft.service])

  async function upload(file: File) {
    setUploading(true)
    setUploadNote(null)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      const body = await res.json()
      if (!res.ok) {
        setUploadNote(body.message ?? 'That upload did not work.')
        return
      }
      setImageUrl(body.url)
      onUpdate?.({ imageUrl: body.url })
    } catch {
      setUploadNote('That upload did not work.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Preflight for ${platform(draft.service).label}`}
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,.6)',
        display: 'grid',
        placeItems: 'center',
        padding: 24,
        zIndex: 50,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(1320px, 97vw)',
          maxHeight: '92svh',
          // This dialog is a grid item of the overlay, and a grid item's min-height is
          // `auto`, which resolves to its content. In CSS a resolved min-height BEATS
          // max-height, so the dialog grew to the height of everything inside it and
          // hung off both edges of the screen. min-height: 0 lets max-height win.
          minHeight: 0,
          minWidth: 0,
          background: 'var(--surface)',
          borderRadius: 18,
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) 520px',
          // Without an explicit row track the row is sized to its content, so it grows
          // past the dialog's max-height and the columns are clipped instead of
          // scrolling. minmax(0, 1fr) pins the row to the grid's own height.
          gridTemplateRows: 'minmax(0, 1fr)',
          overflow: 'hidden',
          animation: 'pop 180ms ease both',
        }}
      >
        {/* left: the real thing, live */}
        <div
          style={{
            padding: '22px 26px 26px',
            background: 'var(--ground)',
            display: 'flex',
            flexDirection: 'column',
            // Centring a column that can overflow is a trap: past the fold the top is
            // pushed out of reach and no scrollbar appears. The inner block centres
            // itself with `margin: auto` instead, which does nothing once it overflows.
            justifyContent: 'flex-start',
            gap: 12,
            overflowY: 'auto',
            // A grid item's min-height is auto, which means it grows to its content
            // and overflows the grid instead of scrolling. Without this the column
            // clips, and everything past the fold — the notes, the send button —
            // is unreachable with no scrollbar to hint that it exists.
            minHeight: 0,
            minWidth: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <PlatformIcon service={draft.service} size={15} />
            <span style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--ink-subtle)', letterSpacing: '.02em' }}>
              Live preview · {platform(draft.service).label}
            </span>
            <span style={{ marginLeft: 'auto', fontSize: 11.5, color: 'var(--ink-subtle)' }}>
              {new Date(draft.dueAt).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}{' '}
              {fmtTime(draft.dueAt, channel?.timezone)}
            </span>
          </div>

          <div style={{ maxWidth: 560, width: '100%', margin: 'auto' }}>
            <PostPreview
              service={draft.service}
              channelName={draft.channelName}
              text={text || ' '}
              imageUrl={imageUrl || undefined}
              dueAt={draft.dueAt}
              timeZone={channel?.timezone}
            />
          </div>

          <p style={{ fontSize: 11.5, color: 'var(--ink-subtle)', textAlign: 'center', marginTop: 4 }}>
            Rendered the way {platform(draft.service).label} renders it, not the way Greenroom does.
          </p>

          {otherChannels.length > 0 && (
            <div style={{ marginTop: 22, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span
                  style={{
                    fontSize: 10.5,
                    fontWeight: 700,
                    letterSpacing: '.08em',
                    textTransform: 'uppercase',
                    color: 'var(--ink-subtle)',
                  }}
                >
                  Also on {otherChannels.length === 1 ? 'your other channel' : 'your other channels'}
                </span>
                <button
                  className="btn-ghost"
                  onClick={adaptElsewhere}
                  disabled={adapting}
                  style={{ fontSize: 11.5, padding: '4px 10px', opacity: adapting ? 0.6 : 1 }}
                >
                  {adapting ? 'Adapting…' : adapted ? 'Adapt again' : 'Adapt this post'}
                </button>
              </div>

              {adaptNote && (
                <div style={{ fontSize: 11.5, color: 'var(--ink-subtle)', lineHeight: 1.5 }}>{adaptNote}</div>
              )}

              {!adapted && (
                <p style={{ fontSize: 12, color: 'var(--ink-subtle)', lineHeight: 1.55, maxWidth: '52ch' }}>
                  One post rarely fits another network. This writes a version for each one — same idea,
                  same facts, sentences that belong on that channel. Add the ones you want and they
                  join the week at the same time, as their own posts.
                </p>
              )}

              {adapted &&
                otherChannels.map((c) => {
                  const variantText = adapted[c.id] ?? draft.text
                  const added = !!addedVariants[c.id]
                  return (
                    <div key={c.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span
                          style={{
                            fontSize: 10.5,
                            fontWeight: 700,
                            letterSpacing: '.08em',
                            textTransform: 'uppercase',
                            color: 'var(--ink-subtle)',
                          }}
                        >
                          {platform(c.service).label} · {variantText.length} of {fallbackLimit(c.service)}
                        </span>
                        <button
                          className="btn-ghost"
                          disabled={added || !onAddVariant}
                          onClick={() => {
                            if (!onAddVariant || added) return
                            onAddVariant({
                              id: `${draft.id}-${c.id}`,
                              channelId: c.id,
                              service: c.service,
                              channelName: c.name,
                              dueAt: draft.dueAt,
                              text: variantText,
                              pillar: draft.pillar,
                              limit: fallbackLimit(c.service),
                              chars: variantText.length,
                              source: 'ai',
                              // The image belongs to the post, not to one network's version of it.
                              ...(imageUrl ? { imageUrl } : {}),
                            })
                            setAddedVariants((m) => ({ ...m, [c.id]: true }))
                          }}
                          style={{
                            marginLeft: 'auto',
                            fontSize: 11.5,
                            padding: '4px 10px',
                            opacity: added ? 0.55 : 1,
                          }}
                        >
                          {added ? 'In the week' : `Add to ${variantDay}`}
                        </button>
                      </div>
                      <PostPreview
                        service={c.service}
                        channelName={c.name}
                        text={variantText}
                        imageUrl={imageUrl || undefined}
                        dueAt={draft.dueAt}
                        timeZone={c.timezone}
                      />
                    </div>
                  )
                })}
            </div>
          )}
        </div>

        {/* right: the controls */}
        <div
          style={{
            padding: '22px',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
            borderLeft: '1px solid var(--line)',
            overflowY: 'auto',
            // Same reason as the left column: this has to be allowed to be shorter
            // than its content before overflow can scroll.
            minHeight: 0,
            minWidth: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="pill">{draft.pillar}</span>
            <span style={{ fontSize: 11.5, color: 'var(--ink-subtle)' }}>{draft.channelName}</span>
            <button
              onClick={onClose}
              style={{
                marginLeft: 'auto',
                background: 'none',
                border: 0,
                color: 'var(--ink-subtle)',
                fontSize: 18,
                lineHeight: 1,
                padding: 4,
              }}
              aria-label="Close"
            >
              ×
            </button>
          </div>

            {notes && notes.length > 0 && (
              <div
                ref={notesRef}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  marginTop: 4,
                  flex: '0 0 auto',
                  // Opened from a notification, the note is the reason this post is on
                  // screen — so it gets a ring rather than looking like background.
                  ...(focusNote
                    ? {
                        outline: '2px solid var(--accent)',
                        outlineOffset: 4,
                        borderRadius: 12,
                        padding: 8,
                        background: 'var(--surface)',
                      }
                    : {}),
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
                  {notes.length === 1 ? 'A note from your client' : `${notes.length} notes from your client`}
                </div>
                {/* The notes are context, not the work. Cap their height and let them
                    scroll inside it, or a client who leaves eight notes pushes the
                    editor off the screen — which is what happened. */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 168, overflowY: 'auto' }}>
                  {notes.map((n) => (
                    <div
                      key={n.id}
                      style={{ background: 'var(--surface-2)', borderRadius: 10, padding: '9px 12px' }}
                    >
                      <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--ink-muted)', marginBottom: 3 }}>
                        {n.authorName}
                      </div>
                      <div style={{ fontSize: 13, lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>{n.text}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}


          <textarea
            value={text}
            onChange={(e) => {
              setText(e.target.value)
              onUpdate?.({ text: e.target.value, chars: e.target.value.length })
            }}
            rows={7}
            aria-label="Post text"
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
              // The editor is the reason this dialog exists, so it takes the height
              // that is left rather than a fixed seven rows.
              flex: '1 1 auto',
              minHeight: 220,
            }}
          />

          <Ruler chars={chars} limit={limit} pct={pct} over={over} label={platform(draft.service).label} />

          {/* image */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--ink-subtle)' }}>
              {imageUrl ? 'Replace the visual' : 'This post needs a visual'}
            </div>

            {!imageUrl && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {ideasLoading && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {[0, 1, 2].map((i) => (
                      <div key={i} className="skeleton" style={{ height: 34, borderRadius: 9 }} />
                    ))}
                  </div>
                )}
                {!ideasLoading && ideas.length > 0 && (
                  <>
                    <p style={{ fontSize: 12, color: 'var(--ink-subtle)', lineHeight: 1.5 }}>
                      Try an image of:
                    </p>
                    {/* Ideas as chips, not three full-width rows: they are prompts to
                        read, and stacked they were eating the height the editor needs. */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {ideas.map((idea) => (
                        <div
                          key={idea}
                          style={{
                            fontSize: 12,
                            color: 'var(--ink-muted)',
                            background: 'var(--surface-2)',
                            borderRadius: 100,
                            padding: '5px 11px',
                            lineHeight: 1.4,
                            maxWidth: '100%',
                          }}
                        >
                          {idea}
                        </div>
                      ))}
                    </div>
                  </>
                )}
                {!ideasLoading && ideas.length === 0 && (
                  <p style={{ fontSize: 12, color: 'var(--ink-subtle)', lineHeight: 1.5 }}>
                    Add a photo, a screenshot or a still from the work.
                  </p>
                )}
              </div>
            )}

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
                {uploading ? 'Uploading…' : 'Upload a file'}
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
                value={urlDraft}
                onChange={(e) => setUrlDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && urlDraft.trim()) {
                  setImageUrl(urlDraft.trim())
                  onUpdate?.({ imageUrl: urlDraft.trim() })
                }
                }}
                placeholder="or paste an image URL"
                style={{
                  flex: 1,
                  minWidth: 150,
                  background: 'var(--surface-2)',
                  border: '1px solid var(--line)',
                  borderRadius: 100,
                  padding: '8px 14px',
                  fontSize: 12.5,
                  color: 'var(--ink)',
                  outline: 'none',
                }}
              />
              {/* Enter used to be the only way to commit a pasted URL, and nothing said
                  so: you pasted, and the preview sat there unchanged. */}
              <button
                className="btn-ghost"
                onClick={() => {
                  const v = urlDraft.trim()
                  if (!v) return
                  setImageUrl(v)
                  onUpdate?.({ imageUrl: v })
                }}
                disabled={!urlDraft.trim()}
                style={{
                  fontSize: 12,
                  padding: '7px 13px',
                  opacity: urlDraft.trim() ? 1 : 0.45,
                  cursor: urlDraft.trim() ? 'pointer' : 'default',
                }}
              >
                Add
              </button>
            </div>

            {imageUrl && (
              <button
                onClick={() => {
                  setImageUrl('')
                  setMedia(null)
                  onUpdate?.({ imageUrl: undefined })
                }}
                style={{
                  alignSelf: 'flex-start',
                  background: 'none',
                  border: 0,
                  color: 'var(--ink-subtle)',
                  fontSize: 11.5,
                  fontWeight: 600,
                  padding: 0,
                }}
              >
                Remove image
              </button>
            )}

            {uploadNote && <div style={{ fontSize: 11.5, color: 'var(--stop)', lineHeight: 1.5 }}>{uploadNote}</div>}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <Check
              ok={over <= 0}
              label={over <= 0 ? `Fits ${platform(draft.service).label}` : `Over by ${over} characters`}
            />
            <Check
              ok={!needsImage && (!imageUrl || media?.ok !== false)}
              label={
                needsImage
                  ? 'This post needs a visual'
                  : !imageUrl
                    ? draft.source === 'ai'
                      ? 'Sending without an image'
                      : 'No image'
                    : checking
                      ? 'Checking the image…'
                      : media
                        ? media.message
                        : 'Image attached'
              }
            />
            <Check ok={!duplicate} label={duplicate ? 'Already queued on this channel' : 'Not already queued'} />
            <Check ok={!capped} label={capped ? 'This channel is at its daily limit' : 'Under the daily limit'} />
          </div>

          <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <button
              className="btn"
              disabled={blocked || !!postState}
              onClick={() => onSend({ ...draft, text, chars: text.length, imageUrl: imageUrl || undefined })}
              style={{
                width: '100%',
                opacity: blocked || postState ? 0.55 : 1,
                cursor: blocked || postState ? 'not-allowed' : 'pointer',
              }}
            >
              {postState === 'cleared' ? 'Cleared' : postState === 'in-review' ? 'In review' : sendLabel}
            </button>
            {needsImage && (
              <>
                {/* A proper second button, not a link. For a text-first post this is the
                    normal path, and it used to look like a disclaimer under a dead button. */}
                <button
                  className="btn-ghost"
                  onClick={() => setSkipImage(true)}
                  style={{ width: '100%', padding: '9px 12px', fontSize: 12.5 }}
                >
                  Send without a visual
                </button>
                <p style={{ margin: 0, fontSize: 11.5, color: 'var(--ink-subtle)', textAlign: 'center', lineHeight: 1.4 }}>
                  Or attach one above to send it as it was planned.
                </p>
              </>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes pop { from { opacity: 0; transform: translateY(6px) scale(.995) } to { opacity: 1; transform: none } }
        @media (prefers-reduced-motion: reduce) { * { animation: none !important } }
      `}</style>
    </div>
  )
}

/**
 * The ruler. Ticks every 10% give the eye a scale to move against, and the fill
 * eases so crossing a limit reads as an event rather than a jump.
 */
function Ruler({ chars, limit, pct, over, label }: { chars: number; limit: number; pct: number; over: number; label: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div
        style={{ position: 'relative', height: 18, display: 'flex', alignItems: 'flex-end' }}
        role="img"
        aria-label={`${chars} of ${limit} characters for ${label}`}
      >
        {Array.from({ length: 11 }, (_, i) => (
          <span
            key={i}
            style={{
              position: 'absolute',
              left: `${i * 10}%`,
              bottom: 0,
              width: 1,
              height: i % 5 === 0 ? 8 : 4,
              background: 'var(--line)',
            }}
          />
        ))}
        <div
          style={{
            position: 'absolute',
            left: 0,
            bottom: -1,
            height: 3,
            width: `${pct}%`,
            background: over > 0 ? 'var(--stop)' : 'var(--accent)',
            borderRadius: 2,
            transition: 'width 220ms cubic-bezier(.2,.7,.3,1), background-color 200ms ease',
          }}
        />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--ink-subtle)' }}>
        <span>0</span>
        <span style={{ fontVariantNumeric: 'tabular-nums', color: over > 0 ? 'var(--stop)' : 'var(--ink-subtle)' }}>
          {chars.toLocaleString()} / {limit.toLocaleString()}
        </span>
      </div>
    </div>
  )
}

function Check({ ok, label }: { ok: boolean; label: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 9, fontSize: 12.5, color: 'var(--ink-muted)', lineHeight: 1.45 }}>
      <span className="lamp" style={{ background: ok ? 'var(--ok)' : 'var(--stop)', marginTop: 5 }} />
      <span>{label}</span>
    </div>
  )
}

/** Times read in the channel's timezone, not the viewer's. */
function fmtTime(iso: string, tz: string | undefined) {
  try {
    return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: tz })
  } catch {
    return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  }
}
