'use client'

import { useEffect, useState } from 'react'

type Props = {
  shareId: string
  initialSlug?: string | null
  onSaved?: (slug: string | null) => void
}

export default function ReviewLinkEditor({ shareId, initialSlug, onSaved }: Props) {
  const [slug, setSlug] = useState(initialSlug ?? '')
  const [activeSlug, setActiveSlug] = useState<string | null>(initialSlug ?? null)
  const [busyAction, setBusyAction] = useState<'save' | 'reset' | null>(null)
  const busy = busyAction !== null
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [origin, setOrigin] = useState('')

  useEffect(() => {
    setOrigin(window.location.origin)
  }, [])

  useEffect(() => {
    if (initialSlug !== undefined) {
      setActiveSlug(initialSlug ?? null)
      setSlug(initialSlug ?? '')
    }
  }, [initialSlug])

  const currentBackhalf = activeSlug || shareId
  const fullUrl = `${origin}/r/${currentBackhalf}`

  async function save(nextValue: string, kind: 'save' | 'reset' = 'save') {
    setBusyAction(kind)
    setError(null)
    setSaved(false)
    try {
      const res = await fetch('/api/review-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: nextValue }),
      })
      const body = (await res.json()) as { ok?: boolean; slug?: string | null; error?: string }
      if (!res.ok || !body.ok) {
        setError(body.error ?? 'Could not update the review link.')
        return
      }
      const next = body.slug ?? null
      setActiveSlug(next)
      setSlug(next ?? '')
      setSaved(true)
      onSaved?.(next)
      window.setTimeout(() => setSaved(false), 1800)
    } catch {
      setError('Could not reach Greenroom to save the link.')
    } finally {
      setBusyAction(null)
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(fullUrl)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setError('Could not copy to clipboard.')
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <code
          style={{
            fontSize: 'var(--gr-fs-s)',
            color: 'var(--ink-muted)',
            background: 'var(--surface-2, rgba(255,255,255,0.04))',
            padding: '4px 8px',
            borderRadius: 6,
            wordBreak: 'break-all',
          }}
        >
          {fullUrl}
        </code>
        <button type="button" className="btn-ghost" onClick={copyLink} style={{ marginLeft: 'auto' }}>
          {copied ? 'Copied' : 'Copy link'}
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          void save(slug, 'save')
        }}
        style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}
      >
        <span style={{ fontSize: 'var(--gr-fs-s)', color: 'var(--ink-subtle)' }}>/r/</span>
        <input
          aria-label="Custom client link backhalf"
          className="gr-input"
          value={slug}
          onChange={(e) => {
            setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))
            if (error) setError(null)
          }}
          placeholder={shareId}
          maxLength={40}
          disabled={busy}
          style={{ flex: '1 1 200px', minWidth: 0 }}
        />
        <button type="submit" className="btn" disabled={busy}>
          {busyAction === 'save' ? 'Saving…' : 'Save'}
        </button>
        {activeSlug && (
          <button
            type="button"
            className="btn-ghost"
            disabled={busy}
            onClick={() => void save('', 'reset')}
          >
            {busyAction === 'reset' ? 'Resetting…' : 'Reset'}
          </button>
        )}
      </form>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 20 }}>
        {error && (
          <span className="gr-chip" data-tone="stop" role="alert">
            {error}
          </span>
        )}
        {saved && (
          <span className="gr-chip" data-tone="ok" role="status">
            Saved
          </span>
        )}
        {!error && !saved && (
          <span style={{ fontSize: 'var(--gr-fs-xs, 12px)', color: 'var(--ink-subtle)' }}>
            3–40 lowercase letters, numbers, or hyphens. Your original link ({`/r/${shareId}`}) keeps working too.
          </span>
        )}
      </div>
    </div>
  )
}
