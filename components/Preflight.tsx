'use client'

import { useEffect, useMemo, useState } from 'react'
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
  source: 'ai' | 'template'
  imageUrl?: string
}

type MediaCheck = { ok: boolean; message: string } | null

/**
 * Preflight is per post, per channel. The tabs let a writer check the same words
 * against a different network before committing — which is the question people
 * actually have ("will this also work on X?") rather than a summary of everything.
 *
 * The text is editable here on purpose: noticing a problem at the moment of
 * checking is useless if fixing it means going back and regenerating the week.
 */
export default function Preflight({
  draft,
  channels,
  queued,
  atLimit,
  onClose,
  onSend,
}: {
  draft: Draft
  channels: Channel[]
  queued: Array<{ channelId: string; text: string }>
  atLimit: Record<string, boolean>
  onClose: () => void
  onSend: (draft: Draft) => void
}) {
  const [service, setService] = useState(draft.service)
  const [text, setText] = useState(draft.text)
  const [editing, setEditing] = useState(false)
  const [imageUrl, setImageUrl] = useState(draft.imageUrl ?? '')
  const [urlDraft, setUrlDraft] = useState('')
  const [uploading, setUploading] = useState(false)
  const [uploadNote, setUploadNote] = useState<string | null>(null)
  const [media, setMedia] = useState<MediaCheck>(null)
  const [checking, setChecking] = useState(false)

  const channel = channels.find((c) => c.service === service) ?? channels.find((c) => c.id === draft.channelId)
  const limit = fallbackLimit(service)
  const chars = text.length
  const over = chars - limit
  const pct = Math.min(100, (chars / limit) * 100)

  const duplicate = useMemo(
    () => queued.some((q) => q.channelId === channel?.id && q.text.trim() === text.trim()),
    [queued, channel?.id, text],
  )
  // At limit: the channel has reached its daily posting cap, so this cannot be
  // sent no matter how well the text fits.
  const capped = channel ? atLimit[channel.id] === true : false

  // An attached image that has not been proven reachable blocks sending, because a
  // dead URL fails silently at publish time rather than now.
  const mediaBlocked = Boolean(imageUrl) && media !== null && media.ok === false
  const mediaUnchecked = Boolean(imageUrl) && media === null
  const blocked = over > 0 || duplicate || capped || mediaBlocked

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
      aria-label={`Preflight for ${platform(service).label}`}
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,.55)',
        display: 'grid',
        placeItems: 'center',
        padding: 24,
        zIndex: 50,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(1060px, 100%)',
          maxHeight: '92svh',
          background: 'var(--surface)',
          borderRadius: 18,
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) 400px',
          overflow: 'hidden',
          animation: 'pop 180ms ease both',
        }}
      >
        {/* left: the post as that network would show it */}
        <div
          style={{
            padding: '24px 26px',
            background: 'var(--ground)',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
            overflowY: 'auto',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ display: 'flex', gap: 6 }} role="tablist" aria-label="Channel">
              {channels.map((c) => {
                const on = c.service === service
                return (
                  <button
                    key={c.id}
                    role="tab"
                    aria-selected={on}
                    aria-label={platform(c.service).label}
                    onClick={() => setService(c.service)}
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: '50%',
                      background: on ? 'var(--surface)' : 'var(--surface-2)',
                      border: on ? '1px solid var(--accent)' : '1px solid transparent',
                      display: 'grid',
                      placeItems: 'center',
                      color: on ? 'var(--accent)' : 'var(--ink-muted)',
                    }}
                  >
                    <PlatformIcon service={c.service} size={14} style={{ color: 'inherit' }} />
                  </button>
                )
              })}
            </div>
            <span style={{ marginLeft: 'auto', fontSize: 11.5, fontWeight: 600, color: 'var(--ink-subtle)' }}>
              As it will appear on {platform(service).label}
            </span>
          </div>

          <div className="card" style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: '50%',
                  background: 'var(--surface-2)',
                  display: 'grid',
                  placeItems: 'center',
                  fontSize: 12,
                  fontWeight: 700,
                  color: 'var(--ink-muted)',
                }}
              >
                SN
              </div>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 600 }}>{draft.channelName}</div>
                <div style={{ fontSize: 11.5, color: 'var(--ink-subtle)' }}>
                  {new Date(draft.dueAt).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}
                </div>
              </div>
              <button
                onClick={() => setEditing((e) => !e)}
                style={{
                  marginLeft: 'auto',
                  background: 'none',
                  border: 0,
                  color: 'var(--accent)',
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                {editing ? 'Done' : 'Edit'}
              </button>
            </div>

            {editing ? (
              <textarea
                autoFocus
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={6}
                style={{
                  fontFamily: 'var(--font-prose)',
                  fontSize: 16,
                  lineHeight: 1.5,
                  background: 'var(--surface-2)',
                  color: 'var(--ink)',
                  border: 0,
                  borderRadius: 10,
                  padding: '12px 14px',
                  resize: 'vertical',
                  width: '100%',
                  outline: 'none',
                }}
              />
            ) : (
              <div className="prose" style={{ fontSize: 17, lineHeight: 1.5, overflowWrap: 'anywhere' }}>
                {text}
              </div>
            )}

            {imageUrl && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageUrl}
                  alt=""
                  style={{ width: '100%', maxHeight: 220, objectFit: 'cover', borderRadius: 10, display: 'block' }}
                />
                <button
                  onClick={() => {
                    setImageUrl('')
                    setMedia(null)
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
              </div>
            )}
          </div>

          {/* image attach */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--ink-subtle)' }}>
              {imageUrl ? 'Replace the image' : 'Add an image'}
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <label
                style={{
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: 'var(--ink)',
                  background: 'var(--surface)',
                  border: '1px solid var(--line)',
                  borderRadius: 100,
                  padding: '8px 14px',
                  cursor: 'pointer',
                }}
              >
                {uploading ? 'Uploading…' : 'Upload a file'}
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
              <span style={{ fontSize: 11.5, color: 'var(--ink-subtle)' }}>or</span>
              <input
                value={urlDraft}
                onChange={(e) => setUrlDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && urlDraft.trim()) setImageUrl(urlDraft.trim())
                }}
                placeholder="Paste an image URL"
                style={{
                  flex: 1,
                  minWidth: 200,
                  background: 'var(--surface)',
                  border: '1px solid var(--line)',
                  borderRadius: 100,
                  padding: '8px 14px',
                  fontSize: 12.5,
                  color: 'var(--ink)',
                  outline: 'none',
                }}
              />
              <button
                onClick={() => urlDraft.trim() && setImageUrl(urlDraft.trim())}
                style={{
                  background: 'var(--surface-2)',
                  border: 0,
                  borderRadius: 100,
                  padding: '8px 14px',
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: 'var(--ink)',
                }}
              >
                Use it
              </button>
            </div>
            {uploadNote && <div style={{ fontSize: 11.5, color: 'var(--stop)', lineHeight: 1.5 }}>{uploadNote}</div>}
          </div>

          <p style={{ marginTop: 'auto', fontSize: 12, color: 'var(--ink-subtle)', lineHeight: 1.5 }}>
            Buffer fetches this image when the post publishes, not now — so it has to still be there then.
          </p>
        </div>

        {/* right: the checks */}
        <div
          style={{
            padding: '22px',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
            borderLeft: '1px solid var(--line)',
            overflowY: 'auto',
          }}
        >
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink-muted)' }}>Preflight</div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: 'var(--ink-muted)', fontWeight: 500 }}>
            <span className="lamp lamp-wait" />
            {platform(service).label} ·{' '}
            {new Date(draft.dueAt).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' })} ·{' '}
            {fmtTime(draft.dueAt, channel?.timezone)}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            <div
              style={{ height: 9, borderRadius: 5, background: 'var(--surface-2)', position: 'relative', overflow: 'hidden' }}
              role="img"
              aria-label={`${chars} of ${limit} characters`}
            >
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  bottom: 0,
                  width: `${pct}%`,
                  background: over > 0 ? 'var(--stop)' : 'var(--ok)',
                  transition: 'width 220ms ease',
                }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--ink-subtle)', fontWeight: 500 }}>
              <span>0</span>
              <span>
                {chars} of {limit.toLocaleString()} characters
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <Check ok={over <= 0} label={over <= 0 ? `Fits ${platform(service).label}` : `Over by ${over} on ${platform(service).label}`} />
            {imageUrl ? (
              <Check
                ok={media?.ok !== false}
                label={
                  checking
                    ? 'Checking the image…'
                    : media
                      ? media.message
                      : mediaUnchecked
                        ? 'Image attached, not checked yet'
                        : 'Image attached'
                }
              />
            ) : (
              <Check ok label="No image attached" />
            )}
            <Check ok={!duplicate} label={duplicate ? 'This text is already queued on this channel' : 'Not already queued on this channel'} />
            <Check ok={!capped} label={capped ? 'This channel is at its daily posting limit' : 'Channel is under its daily limit'} />
          </div>

          <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <button
              className="btn"
              disabled={blocked}
              onClick={() => onSend({ ...draft, text, chars: text.length, imageUrl: imageUrl || undefined })}
              style={{ width: '100%', opacity: blocked ? 0.45 : 1, cursor: blocked ? 'not-allowed' : 'pointer' }}
            >
              Send to review
            </button>
            <button className="btn-ghost" onClick={onClose} style={{ width: '100%' }}>
              Close
            </button>
            <p style={{ fontSize: 11, color: 'var(--ink-subtle)', textAlign: 'center', lineHeight: 1.45 }}>
              Checked against the documented limits for each channel.
            </p>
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

function Check({ ok, label }: { ok: boolean; label: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 9, fontSize: 13, color: 'var(--ink-muted)', lineHeight: 1.45 }}>
      <span className="lamp" style={{ background: ok ? 'var(--ok)' : 'var(--stop)', marginTop: 6 }} />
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
