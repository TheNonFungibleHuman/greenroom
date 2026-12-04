'use client'

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { toast } from '@yusufceng1z/ding-react'
import PostPreview from './PostPreview'
import PlatformIcon from './PlatformIcon'
import { fallbackLimit, platform } from '@/lib/platforms'
import { isVideoUrl } from '@/lib/media-kind'
import type { Channel } from '@/lib/buffer'
import type { PostEvent } from '@/lib/audit'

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
type TabId = 'preview' | 'review' | 'history'
type AdaptStatus = { tone: 'ok' | 'wait' | 'stop'; message: string } | null

const TABS: Array<{ id: TabId; label: string }> = [
  { id: 'preview', label: 'Preview' },
  { id: 'review', label: 'Review' },
  { id: 'history', label: 'History' },
]

const RULER_TICKS = 48

/**
 * Gestalt Post Inspector & Preflight Gate.
 *
 * Supports both `mode="inspector"` (embedded inside the 432px right-hand stage
 * with no backdrop) and `mode="modal"` (native `<dialog>` fallback overlay).
 */
export default function Preflight({
  draft,
  channels,
  queued,
  atLimit,
  notes,
  onReplyNote,
  focusNote = false,
  onClose,
  onSend,
  sendLabel = 'Send to review',
  postState,
  onUpdate,
  onAddVariant,
  mode = 'modal',
  auditEvents,
  dailyUsage,
  shareUrl,
  accountType,
  onEdit,
  onPull,
}: {
  draft: Draft
  channels: Channel[]
  queued: Array<{ channelId: string; text: string }>
  atLimit: Record<string, boolean>
  /** Notes the client left on this post through the shared link. */
  notes?: Array<{ id: string; authorName: string; authorRole?: 'client' | 'owner'; text: string; createdAt: string }>
  onReplyNote?: (text: string) => Promise<boolean>
  /** Opened from a notification: focus Review and scroll the client note into view. */
  focusNote?: boolean
  onClose: () => void
  onSend: (draft: Draft) => void
  /** What the send button says. A personal account schedules; a client account sends for review. */
  sendLabel?: string
  postState?: 'in-review' | 'cleared'
  onUpdate?: (patch: Partial<Draft>) => void
  onAddVariant?: (variant: Draft) => void
  mode?: 'modal' | 'inspector'
  auditEvents?: PostEvent[]
  dailyUsage?: { used: number; limit: number }
  shareUrl?: string | null
  accountType?: 'personal' | 'client'
  onEdit?: () => void
  onPull?: () => void
}) {
  const [text, setText] = useState(draft.text)
  const [imageUrl, setImageUrl] = useState(draft.imageUrl ?? '')
  const [urlDraft, setUrlDraft] = useState('')
  const [replyText, setReplyText] = useState('')
  const [replying, setReplying] = useState(false)
  const [replyError, setReplyError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadNote, setUploadNote] = useState<string | null>(null)
  const [media, setMedia] = useState<MediaCheck>(null)
  const [checking, setChecking] = useState(false)
  const [ideas, setIdeas] = useState<string[]>([])
  const [ideasLoading, setIdeasLoading] = useState(false)
  const [skipImage, setSkipImage] = useState(false)

  const [tab, setTab] = useState<TabId>(focusNote ? 'review' : 'preview')
  const [editOpen, setEditOpen] = useState(false)
  const [visualOpen, setVisualOpen] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)

  const [adapted, setAdapted] = useState<Record<string, string>>({})
  const [adapting, setAdapting] = useState(false)
  const [adaptStatus, setAdaptStatus] = useState<AdaptStatus>(null)
  const [addedVariants, setAddedVariants] = useState<Record<string, boolean>>({})
  const [activeSlide, setActiveSlide] = useState(0)

  const dialogRef = useRef<HTMLDialogElement>(null)
  const carouselRef = useRef<HTMLDivElement>(null)
  const notesRef = useRef<HTMLDivElement>(null)
  const quickEditRef = useRef<HTMLTextAreaElement>(null)
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])
  const askedIdeas = useRef(false)
  const lastDraftId = useRef(draft.id)
  const lastPropText = useRef(draft.text)
  const lastPropImage = useRef(draft.imageUrl ?? '')
  const baseId = useId()

  // Reset post-scoped state when selecting a different post inside the persistent inspector.
  useEffect(() => {
    if (lastDraftId.current !== draft.id) {
      lastDraftId.current = draft.id
      lastPropText.current = draft.text
      lastPropImage.current = draft.imageUrl ?? ''
      setText(draft.text)
      setImageUrl(draft.imageUrl ?? '')
      setUrlDraft('')
      setUploadNote(null)
      setMedia(null)
      setIdeas([])
      askedIdeas.current = false
      setSkipImage(false)
      setAdapted({})
      setAdaptStatus(null)
      setAddedVariants({})
      setActiveSlide(0)
      setEditOpen(false)
      setVisualOpen(false)
      setTab(focusNote ? 'review' : 'preview')
      if (carouselRef.current) carouselRef.current.scrollTo({ left: 0 })
      return
    }
    if (draft.text !== lastPropText.current) {
      lastPropText.current = draft.text
      setText(draft.text)
    }
    const nextImg = draft.imageUrl ?? ''
    if (nextImg !== lastPropImage.current) {
      lastPropImage.current = nextImg
      setImageUrl(nextImg)
    }
  }, [draft.id, draft.text, draft.imageUrl, focusNote])

  // Native <dialog> lifecycle for modal fallback mode + Safari closedBy fallback.
  useEffect(() => {
    if (mode !== 'modal') return
    const dialog = dialogRef.current
    if (!dialog) return
    if (!dialog.open) {
      try {
        dialog.showModal()
      } catch {
        /* ignore if already open or detached */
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
  }, [mode, onClose])

  // Notification deep-link: switch to Review and scroll the client note into view.
  useEffect(() => {
    if (!focusNote) return
    setTab('review')
    const timer = window.setTimeout(() => {
      notesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 120)
    return () => window.clearTimeout(timer)
  }, [focusNote, draft.id])

  // Reachability check whenever an image/video URL is attached.
  useEffect(() => {
    if (!imageUrl) {
      setMedia(null)
      setChecking(false)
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

  // Concrete shot ideas when a draft has no visual yet.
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

  const primaryChannel = useMemo(
    () => channels.find((c) => c.id === draft.channelId),
    [channels, draft.channelId],
  )
  const otherChannels = useMemo(
    () => channels.filter((c) => c.id !== draft.channelId),
    [channels, draft.channelId],
  )
  const carouselChannels = useMemo(
    () => [
      primaryChannel ?? {
        id: draft.channelId,
        name: draft.channelName,
        service: draft.service,
        descriptor: platform(draft.service).label,
        isQueuePaused: false,
        timezone: 'UTC',
        postingSchedule: [],
      },
      ...otherChannels,
    ],
    [primaryChannel, otherChannels, draft.channelId, draft.channelName, draft.service],
  )

  const activeChannel = carouselChannels[activeSlide] ?? carouselChannels[0]
  const isPrimarySlide = activeChannel.id === draft.channelId
  const activeText = isPrimarySlide ? text : adapted[activeChannel.id] ?? text
  const activeLimit = isPrimarySlide
    ? draft.limit || fallbackLimit(draft.service)
    : fallbackLimit(activeChannel.service)
  const activeChars = activeText.length
  const activeOver = activeChars - activeLimit
  const activeLabel = platform(activeChannel.service).label

  // Primary-channel readiness governs whether this draft can be sent.
  const primaryLabel = platform(draft.service).label
  const primaryChars = text.length
  const primaryLimit = draft.limit || fallbackLimit(draft.service)
  const primaryOver = primaryChars - primaryLimit
  const duplicate = useMemo(
    () => queued.some((q) => q.channelId === draft.channelId && q.text.trim() === text.trim()),
    [queued, draft.channelId, text],
  )
  const limitOk = (dailyUsage ? dailyUsage.used <= dailyUsage.limit : true) && atLimit[draft.channelId] !== true
  const mediaBlocked = Boolean(imageUrl) && media !== null && media.ok === false
  const needsImage = draft.source === 'ai' && !imageUrl && !skipImage
  const visualOk = !needsImage && (!imageUrl || media?.ok !== false)
  const fitOk = primaryOver <= 0

  const passedCount = [fitOk, visualOk, !duplicate, limitOk].filter(Boolean).length
  const blocked = primaryOver > 0 || duplicate || !limitOk || mediaBlocked || needsImage

  const sortedEvents = useMemo(() => {
    if (!auditEvents || auditEvents.length === 0) return []
    return [...auditEvents].sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
  }, [auditEvents])

  const statusMeta = useMemo(() => {
    if (postState === 'cleared') return { label: 'Cleared', tone: 'ok' as const }
    if (postState === 'in-review') {
      const latestStatus = sortedEvents.find((e) =>
        e.kind === 'approved' || e.kind === 'sent' || e.kind === 'pulled',
      )
      if (latestStatus?.kind === 'approved') return { label: 'Approved', tone: 'ok' as const }
      return { label: 'In review', tone: 'wait' as const }
    }
    return { label: 'Draft', tone: undefined }
  }, [postState, sortedEvents])

  const title = useMemo(() => deriveTitle(text, draft.pillar), [text, draft.pillar])
  const metaLine = useMemo(
    () => `${fmtDateTime(draft.dueAt, primaryChannel?.timezone, 'Unscheduled')} · ${primaryChannel?.timezone?.replace(/_/g, ' ') || 'UTC'} · ${draft.pillar}`,
    [draft.dueAt, primaryChannel?.timezone, draft.pillar],
  )
  const variantDay = useMemo(() => {
    const d = new Date(draft.dueAt)
    return Number.isNaN(d.getTime())
      ? 'the week'
      : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', timeZone: primaryChannel?.timezone })
  }, [draft.dueAt, primaryChannel?.timezone])

  async function adaptChannel(target?: Channel) {
    const list = target ? [target] : otherChannels
    if (list.length === 0) return
    setAdapting(true)
    setAdaptStatus(null)
    try {
      let brief: unknown
      try {
        const raw = localStorage.getItem('gr-brief')
        if (raw) brief = JSON.parse(raw)
      } catch {
        /* brief is optional */
      }
      const res = await fetch('/api/adapt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          channels: list.map((c) => ({ id: c.id, service: c.service })),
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
          message: body.error || 'Could not adapt right now. Try again in a moment.',
        })
        return
      }
      const next: Record<string, string> = { ...adapted }
      let count = 0
      for (const item of body.adapted) {
        if (item.channelId && typeof item.text === 'string' && item.text.trim()) {
          next[item.channelId] = item.text.trim()
          count += 1
        }
      }
      if (count === 0) {
        setAdaptStatus({ tone: 'stop', message: 'No adapted version was returned. Try again.' })
        return
      }
      setAdapted(next)
      setAdaptStatus(
        body.degraded
          ? { tone: 'wait', message: 'AI was unavailable, so this was trimmed to fit rather than rewritten.' }
          : { tone: 'ok', message: 'Rewritten for that channel. Same facts, tailored sentences.' },
      )
    } catch {
      setAdaptStatus({ tone: 'stop', message: 'Adaptation failed. Try again in a moment.' })
    } finally {
      setAdapting(false)
    }
  }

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

  function selectSlide(idx: number) {
    setActiveSlide(idx)
    const el = carouselRef.current
    if (!el) return
    el.scrollTo({ left: idx * el.clientWidth, behavior: 'smooth' })
  }

  function handleCarouselScroll() {
    const el = carouselRef.current
    if (!el || el.clientWidth <= 0) return
    const idx = Math.round(el.scrollLeft / el.clientWidth)
    const clamped = Math.max(0, Math.min(carouselChannels.length - 1, idx))
    if (clamped !== activeSlide) setActiveSlide(clamped)
  }

  function handleTabKeyDown(e: React.KeyboardEvent<HTMLButtonElement>, idx: number) {
    let next = -1
    if (e.key === 'ArrowRight') next = (idx + 1) % TABS.length
    else if (e.key === 'ArrowLeft') next = (idx - 1 + TABS.length) % TABS.length
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = TABS.length - 1
    if (next < 0) return
    e.preventDefault()
    setTab(TABS[next].id)
    tabRefs.current[next]?.focus()
  }

  function handleEditAction() {
    if (onEdit) {
      onEdit()
      return
    }
    setTab('preview')
    setEditOpen((open) => {
      const next = !open
      if (!next) setVisualOpen(false)
      if (next) {
        window.setTimeout(() => quickEditRef.current?.focus(), 60)
      }
      return next
    })
  }

  async function copyShareLink() {
    if (!shareUrl) return
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopiedLink(true)
      toast.success('Review link copied.')
      window.setTimeout(() => setCopiedLink(false), 2000)
    } catch {
      toast.error('Could not copy the link.')
    }
  }

  const tabIndex = TABS.findIndex((t) => t.id === tab)

  const body = (
    <div
      className="gr-preflight-root"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        minHeight: 0,
        minWidth: 0,
        overflow: 'hidden',
        background: 'var(--surface)',
        color: 'var(--ink)',
      }}
    >
      {/* Inspector Header (.ih) */}
      <header style={{ padding: '18px 20px 0', flex: '0 0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span
            style={{
              width: 28,
              height: 28,
              borderRadius: 'var(--gr-r-pill)',
              background: 'var(--solid)',
              boxShadow: 'inset 0 0 0 1px var(--line-2)',
              display: 'grid',
              placeItems: 'center',
              flex: '0 0 auto',
            }}
          >
            <PlatformIcon service={draft.service} size={13} />
          </span>
          <div style={{ minWidth: 0, display: 'flex', alignItems: 'baseline', gap: 6 }}>
            <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--ink)' }}>
              {platform(draft.service).label}
            </span>
            {draft.channelName && (
              <span
                style={{
                  fontSize: 12,
                  color: 'var(--ink-subtle)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {draft.channelName}
              </span>
            )}
          </div>

          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6, flex: '0 0 auto' }}>
            <span className="gr-chip" data-tone={statusMeta.tone}>
              {statusMeta.label}
            </span>
            {onEdit && (
              <button
                type="button"
                className="gr-pf-icon-btn"
                onClick={onEdit}
                aria-label="Edit post"
                title="Edit post"
                style={ICON_BTN}
              >
                <EditIcon />
              </button>
            )}
            {mode === 'modal' && (
              <button
                type="button"
                className="gr-pf-icon-btn"
                onClick={onClose}
                aria-label="Close"
                style={{ ...ICON_BTN, fontSize: 18 }}
              >
                ×
              </button>
            )}
          </div>
        </div>

        <h2
          id={`${baseId}-title`}
          style={{
            marginTop: 14,
            fontSize: 'clamp(19px, 1.5vw, 22px)',
            fontWeight: 500,
            lineHeight: 1.24,
            letterSpacing: '-0.022em',
            color: 'var(--ink)',
            overflowWrap: 'anywhere',
          }}
        >
          {title}
        </h2>
        <p style={{ marginTop: 4, fontSize: 12, color: 'var(--ink-muted)', lineHeight: 1.4 }}>
          {metaLine}
        </p>
      </header>

      {/* 3 Accessible Tabs */}
      <div
        role="tablist"
        aria-label="Post inspector"
        style={{
          position: 'relative',
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          padding: 3,
          margin: '16px 20px 0',
          borderRadius: 'var(--gr-r-ctl)',
          background: 'var(--gr-well)',
          boxShadow: 'inset 0 0 0 1px var(--line), inset 0 1px 2px color-mix(in srgb, var(--ink) 16%, transparent)',
          flex: '0 0 auto',
        }}
      >
        {/* Sliding active indicator synchronized with aria-selected */}
        <span
          aria-hidden
          style={{
            position: 'absolute',
            left: 3,
            top: 3,
            bottom: 3,
            width: 'calc((100% - 6px) / 3)',
            borderRadius: 'var(--gr-r-in)',
            background: 'var(--gr-lift-3)',
            boxShadow: 'inset 0 0 0 1px var(--line), inset 0 1px 0 var(--gr-hi)',
            transform: `translateX(${tabIndex * 100}%)`,
            transition: 'transform 180ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1))',
            pointerEvents: 'none',
          }}
        />
        {TABS.map((t, idx) => {
          const selected = tab === t.id
          const badge =
            t.id === 'review' && notes && notes.length > 0
              ? notes.length
              : t.id === 'history' && sortedEvents.length > 0
                ? sortedEvents.length
                : null
          return (
            <button
              key={t.id}
              ref={(el) => {
                tabRefs.current[idx] = el
              }}
              id={`${baseId}-tab-${t.id}`}
              type="button"
              className="gr-pf-tab"
              role="tab"
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              onClick={() => setTab(t.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              style={{
                position: 'relative',
                zIndex: 1,
                minHeight: 30,
                padding: '0 8px',
                border: 0,
                borderRadius: 'var(--gr-r-in)',
                background: 'transparent',
                color: selected ? 'var(--ink)' : 'var(--ink-muted)',
                fontSize: 13,
                fontWeight: 500,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                transition:
                  'color 150ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1)), transform 140ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1))',
              }}
            >
              <span>{t.label}</span>
              {badge !== null && (
                <span
                  style={{
                    fontSize: 11,
                    fontVariantNumeric: 'tabular-nums',
                    color: selected ? 'var(--ink-muted)' : 'var(--ink-subtle)',
                  }}
                >
                  {badge}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Scrollable Inspector Body */}
      <div style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', paddingBottom: 18 }}>
        {/* TAB 1: PREVIEW */}
        <div
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-preview`}
          hidden={tab !== 'preview'}
          className={tab === 'preview' ? 'gr-swap-in' : undefined}
        >
          {/* Channel Carousel */}
          <div
            ref={carouselRef}
            onScroll={handleCarouselScroll}
            className="gr-carousel"
            style={{
              display: 'flex',
              overflowX: 'auto',
              scrollSnapType: 'x mandatory',
              scrollbarWidth: 'none',
              padding: '16px 0 8px',
            }}
          >
            {carouselChannels.map((c) => {
              const isNative = c.id === draft.channelId
              const variantText = isNative ? text : adapted[c.id]
              const isAdded = Boolean(addedVariants[c.id])
              return (
                <div
                  key={c.id}
                  style={{
                    flex: '0 0 100%',
                    minWidth: 0,
                    scrollSnapAlign: 'center',
                    padding: '0 20px',
                    boxSizing: 'border-box',
                  }}
                >
                  {isNative || variantText ? (
                    <PostPreview
                      expandable
                      service={c.service}
                      channelName={isNative ? draft.channelName : c.name}
                      text={(variantText ?? text) || ' '}
                      imageUrl={imageUrl || undefined}
                      dueAt={draft.dueAt}
                      timeZone={c.timezone}
                    />
                  ) : (
                    <div
                      style={{
                        background: 'var(--surface-2)',
                        borderRadius: 'var(--gr-r-card)',
                        boxShadow: 'inset 0 0 0 1px var(--line), inset 0 1px 0 var(--gr-hi)',
                        padding: 16,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <PlatformIcon service={c.service} size={15} />
                        <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink)' }}>
                          {platform(c.service).label}
                        </span>
                        <span style={{ fontSize: 12, color: 'var(--ink-subtle)' }}>{c.name}</span>
                      </div>
                      <p style={{ fontSize: 13, color: 'var(--ink-muted)', lineHeight: 1.5 }}>
                        Adapt this post for {platform(c.service).label} — same facts, rewritten for its{' '}
                        {fallbackLimit(c.service).toLocaleString()}-character format.
                      </p>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn-ghost"
                          onClick={() => adaptChannel(c)}
                          disabled={adapting}
                          style={{ height: 34, padding: '0 12px', fontSize: 12.5 }}
                        >
                          {adapting ? 'Adapting…' : `Adapt for ${platform(c.service).label}`}
                        </button>
                      </div>
                    </div>
                  )}

                  {!isNative && variantText && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
                      <button
                        type="button"
                        className="btn-ghost"
                        disabled={isAdded || !onAddVariant}
                        onClick={() => {
                          if (!onAddVariant || isAdded) return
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
                            ...(imageUrl ? { imageUrl } : {}),
                          })
                          setAddedVariants((m) => ({ ...m, [c.id]: true }))
                        }}
                        style={{ height: 30, padding: '0 10px', fontSize: 12, opacity: isAdded ? 0.6 : 1 }}
                      >
                        {isAdded ? `Added to ${variantDay}` : `Add ${platform(c.service).label} version`}
                      </button>
                      <button
                        type="button"
                        className="btn-ghost"
                        disabled={adapting}
                        onClick={() => adaptChannel(c)}
                        style={{ height: 30, padding: '0 10px', fontSize: 12 }}
                      >
                        {adapting ? 'Adapting…' : 'Rewrite'}
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {/* Carousel Dots */}
          {carouselChannels.length > 1 && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
                padding: '2px 20px 10px',
              }}
            >
              {carouselChannels.map((c, idx) => {
                const on = idx === activeSlide
                return (
                  <button
                    key={c.id}
                    type="button"
                    className="gr-pf-dot"
                    onClick={() => selectSlide(idx)}
                    aria-label={`Show ${platform(c.service).label} preview`}
                    aria-pressed={on}
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 'var(--gr-r-pill)',
                      border: 0,
                      display: 'grid',
                      placeItems: 'center',
                      background: on ? 'var(--gr-lift-3)' : 'transparent',
                      boxShadow: on ? 'inset 0 0 0 1px var(--line-2)' : 'none',
                      opacity: on ? 1 : 0.55,
                      transition:
                        'opacity 140ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1)), background-color 140ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1)), box-shadow 140ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1)), transform 140ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1))',
                    }}
                  >
                    <PlatformIcon service={c.service} size={12} />
                  </button>
                )
              })}
            </div>
          )}

          {adaptStatus && (
            <div style={{ padding: '0 20px 10px' }}>
              <div className="gr-chip" data-tone={adaptStatus.tone} style={{ width: '100%', height: 'auto', padding: '7px 10px', whiteSpace: 'normal', lineHeight: 1.4 }}>
                {adaptStatus.message}
              </div>
            </div>
          )}

          {/* Preflight Checklist (data-tour="preflight") */}
          <section
            data-tour="preflight"
            aria-label="Preflight checks"
            style={{
              margin: '6px 20px 0',
              paddingTop: 14,
              borderTop: '1px solid var(--line)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 }}>
              <span style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--ink)' }}>Preflight</span>
              <span
                style={{
                  fontSize: 12.5,
                  fontVariantNumeric: 'tabular-nums',
                  fontWeight: 500,
                  color: passedCount === 4 ? 'var(--ok)' : 'var(--ink-muted)',
                }}
              >
                {passedCount} / 4
              </span>
            </div>

            {/* Check 1: Character Fit + 48-Tick Gestalt Ruler (always bound to primary draft channel) */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <CheckRow
                ok={fitOk}
                label={fitOk ? `Fits ${primaryLabel}` : `Over by ${primaryOver} characters`}
                value={`${primaryChars.toLocaleString()} / ${primaryLimit.toLocaleString()}`}
                valueColor={fitOk ? 'var(--ink-muted)' : 'var(--stop)'}
              />
              <TickRuler chars={primaryChars} limit={primaryLimit} label={primaryLabel} />
              {!isPrimarySlide && (
                <div
                  style={{
                    paddingLeft: 24,
                    fontSize: 11.5,
                    lineHeight: 1.35,
                    color: activeOver > 0 ? 'var(--lamp-wait)' : 'var(--ink-subtle)',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  Previewing {activeLabel}: {activeChars.toLocaleString()} / {activeLimit.toLocaleString()}
                  {activeOver > 0
                    ? ` (over ${activeLabel} limit by ${activeOver})`
                    : adapted[activeChannel.id]
                      ? ' (adapted)'
                      : ''}
                </div>
              )}
            </div>

            {/* Check 2: Visual & Reachability */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <CheckRow
                ok={visualOk}
                pending={Boolean(imageUrl) && checking}
                label={
                  mediaBlocked
                    ? media?.message ?? 'Visual URL could not be reached'
                    : checking
                      ? 'Checking visual reachability…'
                      : imageUrl
                        ? media?.ok
                          ? 'Visual reachable'
                          : 'Has a visual'
                        : needsImage
                          ? 'Needs a visual'
                          : skipImage
                            ? 'Sending without a visual'
                            : 'No visual attached'
                }
                value={
                  imageUrl
                    ? isVideoUrl(imageUrl)
                      ? '1 video'
                      : '1 image'
                    : 'No visual'
                }
                valueColor={mediaBlocked ? 'var(--stop)' : 'var(--ink-muted)'}
              />
              {!imageUrl && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, paddingLeft: 24, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => {
                      setVisualOpen(true)
                      setEditOpen(true)
                    }}
                    style={{ height: 28, padding: '0 10px', fontSize: 12 }}
                  >
                    + Add image
                  </button>
                  {needsImage && (
                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={() => setSkipImage(true)}
                      style={{ height: 28, padding: '0 10px', fontSize: 12, color: 'var(--ink-muted)' }}
                    >
                      Send without image
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Check 3: Duplicate Check */}
            <CheckRow
              ok={!duplicate}
              label={duplicate ? 'Already queued on this channel' : 'Not already queued'}
            />

            {/* Check 4: Real Daily Limit */}
            <CheckRow
              ok={limitOk}
              label={
                limitOk
                  ? 'Under the daily limit'
                  : dailyUsage && dailyUsage.used > dailyUsage.limit
                    ? 'Over the daily limit'
                    : 'Channel is at its daily limit'
              }
              value={dailyUsage ? `${dailyUsage.used} of ${dailyUsage.limit} today` : undefined}
              valueColor={limitOk ? 'var(--ink-muted)' : 'var(--stop)'}
            />
          </section>

          {/* Inline Collapsible Quick-Edit & Visual Controls */}
          <section style={{ margin: '14px 20px 0', paddingTop: 12, borderTop: '1px solid var(--line)' }}>
            <button
              type="button"
              onClick={() =>
                setEditOpen((v) => {
                  const next = !v
                  if (!next) setVisualOpen(false)
                  return next
                })
              }
              aria-expanded={editOpen || visualOpen}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '6px 0',
                border: 0,
                background: 'none',
                color: 'var(--ink-muted)',
                fontSize: 12.5,
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              <span>{editOpen || visualOpen ? 'Hide quick edit & visual' : 'Quick edit copy & visual'}</span>
              <span style={{ fontSize: 11, color: 'var(--ink-subtle)' }}>{editOpen || visualOpen ? '▲' : '▼'}</span>
            </button>

            {(editOpen || visualOpen) && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 8 }}>
                <textarea
                  ref={quickEditRef}
                  className="gr-input"
                  value={text}
                  onChange={(e) => {
                    const nextText = e.target.value
                    setText(nextText)
                    onUpdate?.({ text: nextText, chars: nextText.length })
                  }}
                  rows={5}
                  aria-label="Post text"
                  style={{
                    fontFamily: 'var(--font-prose)',
                    fontSize: 14.5,
                    lineHeight: 1.55,
                    resize: 'vertical',
                    minHeight: 112,
                  }}
                />

                {/* Visual attach / URL / AI ideas */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                    <label
                      className="btn-ghost"
                      style={{
                        height: 34,
                        padding: '0 12px',
                        fontSize: 12.5,
                        cursor: 'pointer',
                      }}
                    >
                      {uploading ? 'Uploading…' : imageUrl ? 'Replace file' : 'Upload file'}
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
                          const v = urlDraft.trim()
                          setImageUrl(v)
                          onUpdate?.({ imageUrl: v })
                        }
                      }}
                      placeholder="Paste image or video URL"
                      aria-label="Visual URL"
                      style={{ flex: 1, minWidth: 130, height: 34, padding: '0 10px', fontSize: 12.5 }}
                    />
                    <button
                      type="button"
                      className="btn-ghost"
                      disabled={!urlDraft.trim()}
                      onClick={() => {
                        const v = urlDraft.trim()
                        if (!v) return
                        setImageUrl(v)
                        onUpdate?.({ imageUrl: v })
                      }}
                      style={{
                        height: 34,
                        padding: '0 12px',
                        fontSize: 12.5,
                        opacity: urlDraft.trim() ? 1 : 0.45,
                      }}
                    >
                      Add
                    </button>
                  </div>

                  {imageUrl && (
                    <button
                      type="button"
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
                        fontSize: 12,
                        fontWeight: 500,
                        padding: 0,
                      }}
                    >
                      Remove visual
                    </button>
                  )}

                  {uploadNote && (
                    <div style={{ fontSize: 12, color: 'var(--stop)', lineHeight: 1.45 }}>{uploadNote}</div>
                  )}

                  {!imageUrl && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {ideasLoading && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          {[0, 1].map((i) => (
                            <div key={i} className="skeleton" style={{ height: 28, borderRadius: 'var(--gr-r-in)' }} />
                          ))}
                        </div>
                      )}
                      {!ideasLoading && ideas.length > 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                          <span style={{ fontSize: 11.5, color: 'var(--ink-subtle)' }}>Visual shot ideas:</span>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            {ideas.map((idea) => (
                              <span key={idea} className="gr-chip" style={{ height: 'auto', padding: '5px 8px', whiteSpace: 'normal', lineHeight: 1.35, fontWeight: 400 }}>
                                {idea}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>

        {/* TAB 2: REVIEW */}
        <div
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-review`}
          hidden={tab !== 'review'}
          className={tab === 'review' ? 'gr-swap-in' : undefined}
          style={{ padding: '16px 20px', display: tab === 'review' ? 'flex' : 'none', flexDirection: 'column', gap: 14 }}
        >
          {accountType === 'personal' ? (
            <div
              style={{
                padding: 14,
                borderRadius: 'var(--gr-r-card)',
                background: 'var(--gr-lift-1)',
                boxShadow: 'inset 0 0 0 1px var(--line)',
                fontSize: 13,
                lineHeight: 1.5,
                color: 'var(--ink-muted)',
              }}
            >
              Personal accounts schedule directly to Buffer without a client review step.
            </div>
          ) : (
            <>
              {shareUrl ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div
                    className="gr-well"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '5px 5px 5px 12px',
                      minHeight: 40,
                    }}
                  >
                    <span
                      style={{
                        flex: 1,
                        minWidth: 0,
                        fontSize: 12.5,
                        color: 'var(--ink-muted)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                      title={shareUrl}
                    >
                      {shareUrl}
                    </span>
                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={copyShareLink}
                      style={{ height: 30, padding: '0 10px', fontSize: 12, flex: '0 0 auto' }}
                    >
                      {copiedLink ? 'Copied' : 'Copy link'}
                    </button>
                  </div>
                  <p style={{ fontSize: 12, color: 'var(--ink-subtle)', lineHeight: 1.45 }}>
                    Clients review and approve posts from this link without needing a Buffer account.
                  </p>
                </div>
              ) : (
                <div
                  style={{
                    padding: 12,
                    borderRadius: 'var(--gr-r-card)',
                    background: 'var(--gr-lift-1)',
                    boxShadow: 'inset 0 0 0 1px var(--line)',
                    fontSize: 12.5,
                    color: 'var(--ink-muted)',
                    lineHeight: 1.5,
                  }}
                >
                  The client review link appears once this post is sent for review.
                </div>
              )}
            </>
          )}

          {/* Two-way Client Notes Chat */}
          <div ref={notesRef} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-subtle)', letterSpacing: '0.02em' }}>
              Notes
            </div>
            {notes && notes.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {notes.map((n) => {
                  const isOwner = n.authorRole === 'owner'
                  return (
                    <div
                      key={n.id}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: isOwner ? 'flex-end' : 'flex-start',
                        gap: 4,
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          fontSize: 11.5,
                          color: 'var(--ink-subtle)',
                          paddingInline: 4,
                        }}
                      >
                        {!isOwner && (
                          <span
                            aria-hidden
                            style={{
                              width: 18,
                              height: 18,
                              borderRadius: 'var(--gr-r-pill)',
                              background: 'var(--gr-lift-3)',
                              boxShadow: 'inset 0 0 0 1px var(--line-2)',
                              display: 'inline-grid',
                              placeItems: 'center',
                              fontSize: 9.5,
                              fontWeight: 600,
                              color: 'var(--ink)',
                            }}
                          >
                            {initialsOf(n.authorName)}
                          </span>
                        )}
                        <span style={{ fontWeight: 600, color: 'var(--ink-muted)' }}>
                          {isOwner ? 'You' : n.authorName}
                        </span>
                        <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                          {fmtDateTime(n.createdAt, primaryChannel?.timezone)}
                        </span>
                      </div>
                      <div
                        style={{
                          maxWidth: '86%',
                          padding: '9px 12px',
                          borderRadius: isOwner ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
                          background: isOwner ? 'var(--gr-selected)' : 'var(--gr-lift-1)',
                          boxShadow:
                            focusNote && !isOwner
                              ? 'inset 0 0 0 1.5px var(--accent)'
                              : isOwner
                                ? 'inset 0 0 0 1px var(--line-2)'
                                : 'inset 0 0 0 1px var(--line)',
                          fontSize: 13,
                          lineHeight: 1.48,
                          color: 'var(--ink)',
                          whiteSpace: 'pre-wrap',
                          wordBreak: 'break-word',
                        }}
                      >
                        {n.text}
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <p style={{ fontSize: 12.5, color: 'var(--ink-subtle)', lineHeight: 1.5 }}>
                No notes on this post yet.
              </p>
            )}

            {onReplyNote && accountType === 'client' && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault()
                  const trimmed = replyText.trim()
                  if (!trimmed || replying) return
                  setReplying(true)
                  setReplyError(null)
                  const ok = await onReplyNote(trimmed)
                  setReplying(false)
                  if (ok) {
                    setReplyText('')
                  } else {
                    setReplyError('Could not send reply. Try again.')
                  }
                }}
                style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
                  <textarea
                    className="gr-input"
                    rows={1}
                    value={replyText}
                    onChange={(e) => {
                      setReplyText(e.target.value)
                      if (replyError) setReplyError(null)
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault()
                        e.currentTarget.form?.requestSubmit()
                      }
                    }}
                    placeholder="Reply to client…"
                    disabled={replying}
                    style={{ flex: 1, minHeight: 36, resize: 'vertical', padding: '8px 10px', fontSize: 13 }}
                  />
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={replying || !replyText.trim()}
                    style={{ height: 36, padding: '0 14px', flexShrink: 0 }}
                  >
                    {replying ? 'Sending…' : 'Send'}
                  </button>
                </div>
                {replyError && (
                  <span style={{ fontSize: 11.5, color: 'var(--gr-stop, #e55)' }} role="alert">
                    {replyError}
                  </span>
                )}
              </form>
            )}
          </div>
        </div>

        {/* TAB 3: HISTORY */}
        <div
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-history`}
          hidden={tab !== 'history'}
          className={tab === 'history' ? 'gr-swap-in' : undefined}
          style={{ padding: '16px 20px' }}
        >
          {sortedEvents.length === 0 ? (
            <div
              style={{
                padding: 14,
                borderRadius: 'var(--gr-r-card)',
                background: 'var(--gr-lift-1)',
                boxShadow: 'inset 0 0 0 1px var(--line)',
                fontSize: 13,
                color: 'var(--ink-muted)',
              }}
            >
              No history recorded for this post yet.
            </div>
          ) : (
            <ol
              style={{
                position: 'relative',
                listStyle: 'none',
                padding: 0,
                margin: 0,
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {sortedEvents.length > 1 && (
                <span
                  aria-hidden
                  style={{
                    position: 'absolute',
                    left: 7.5,
                    top: 10,
                    bottom: 18,
                    width: 1,
                    background: 'var(--line-2)',
                  }}
                />
              )}
              {sortedEvents.map((ev, idx) => {
                const top = idx === 0
                return (
                  <li
                    key={ev.id}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '16px minmax(0, 1fr)',
                      columnGap: 12,
                      paddingBottom: idx === sortedEvents.length - 1 ? 0 : 16,
                    }}
                  >
                    <span
                      aria-hidden
                      style={{
                        position: 'relative',
                        zIndex: 1,
                        marginTop: 5,
                        justifySelf: 'center',
                        width: 7,
                        height: 7,
                        borderRadius: 'var(--gr-r-pill)',
                        background: top ? 'var(--ink)' : 'var(--ink-subtle)',
                        boxShadow: top
                          ? '0 0 0 4px var(--surface), 0 0 0 5px var(--line-2)'
                          : '0 0 0 4px var(--surface)',
                      }}
                    />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
                        <span
                          style={{
                            fontSize: 13,
                            fontWeight: top ? 500 : 400,
                            color: top ? 'var(--ink)' : 'var(--ink-muted)',
                            lineHeight: 1.4,
                          }}
                        >
                          {formatEventLabel(ev, draft.service)}
                        </span>
                        <span
                          style={{
                            fontSize: 11.5,
                            color: 'var(--ink-subtle)',
                            whiteSpace: 'nowrap',
                            fontVariantNumeric: 'tabular-nums',
                          }}
                        >
                          {fmtDateTime(ev.at, primaryChannel?.timezone)}
                        </span>
                      </div>
                      {ev.detail && (
                        <p style={{ marginTop: 2, fontSize: 12, color: 'var(--ink-subtle)', lineHeight: 1.4 }}>
                          {ev.detail}
                        </p>
                      )}
                    </div>
                  </li>
                )
              })}
            </ol>
          )}
        </div>
      </div>

      {/* Pinned Action Tray (.tray) */}
      <footer
        style={{
          padding: 12,
          borderTop: '1px solid var(--line)',
          background: 'var(--surface)',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 8,
          flex: '0 0 auto',
        }}
      >
        <button
          type="button"
          className="btn-ghost"
          onClick={handleEditAction}
          style={{ height: 44, borderRadius: 'var(--gr-r-ctl)', padding: '0 14px' }}
        >
          Edit
        </button>

        {!postState ? (
          <button
            type="button"
            className="btn"
            disabled={blocked}
            onClick={() => onSend({ ...draft, text, chars: text.length, imageUrl: imageUrl || undefined })}
            style={{
              height: 44,
              borderRadius: 'var(--gr-r-ctl)',
              padding: '0 14px',
              opacity: blocked ? 0.5 : 1,
              cursor: blocked ? 'not-allowed' : 'pointer',
            }}
          >
            {sendLabel}
          </button>
        ) : (
          <button
            type="button"
            className="btn-ghost"
            disabled={!onPull}
            onClick={() => onPull?.()}
            style={{
              height: 44,
              borderRadius: 'var(--gr-r-ctl)',
              padding: '0 14px',
              opacity: onPull ? 1 : 0.55,
              cursor: onPull ? 'pointer' : 'not-allowed',
            }}
          >
            Pull draft
          </button>
        )}
      </footer>
      <style>{`
        .gr-carousel::-webkit-scrollbar {
          display: none;
        }
        @keyframes gr-pf-swap-in {
          from {
            opacity: 0;
            transform: translateY(4px);
            filter: blur(1.5px);
          }
          to {
            opacity: 1;
            transform: none;
            filter: none;
          }
        }
        @keyframes gr-pf-swap-in-fade {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
        .gr-preflight-root .gr-swap-in {
          animation: gr-pf-swap-in 180ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1)) both;
        }
        .gr-preflight-root .btn,
        .gr-preflight-root .btn-ghost,
        .gr-pf-icon-btn {
          transition:
            background-color 150ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1)),
            color 150ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1)),
            opacity 140ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1)),
            box-shadow 150ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1)),
            transform 140ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1));
        }
        .gr-preflight-root .btn:not(:disabled):active,
        .gr-preflight-root .btn-ghost:not(:disabled):active,
        .gr-pf-dot:active,
        .gr-pf-tab:active,
        .gr-pf-icon-btn:active {
          transform: scale(0.97);
        }
        @media (prefers-reduced-motion: reduce) {
          .gr-preflight-root .gr-swap-in {
            animation-name: gr-pf-swap-in-fade;
            animation-duration: 140ms;
            animation-timing-function: ease;
          }
        }
      `}</style>
    </div>
  )

  if (mode === 'inspector') {
    return body
  }

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={`${baseId}-title`}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClose={onClose}
      style={{
        width: 'min(480px, calc(100vw - 32px))',
        height: 'min(780px, 88svh)',
        maxWidth: 'calc(100vw - 32px)',
        maxHeight: '88svh',
        margin: 'auto',
        padding: 0,
        border: 0,
        borderRadius: 'var(--gr-r-panel)',
        background: 'var(--surface)',
        boxShadow: 'inset 0 0 0 1px var(--line), inset 0 1px 0 var(--gr-hi), var(--gr-float-shadow)',
        overflow: 'hidden',
      }}
    >
      {body}
    </dialog>
  )
}

function TickRuler({ chars, limit, label }: { chars: number; limit: number; label: string }) {
  const safeLimit = Math.max(1, limit)
  const over = chars > safeLimit
  const litCount = chars === 0 ? 0 : Math.min(RULER_TICKS, Math.max(1, Math.round((chars / safeLimit) * RULER_TICKS)))

  return (
    <div
      role="img"
      aria-label={`${chars.toLocaleString()} of ${safeLimit.toLocaleString()} characters for ${label}`}
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${RULER_TICKS}, minmax(0, 1fr))`,
        alignItems: 'end',
        gap: 2,
        height: 10,
        paddingLeft: 24,
      }}
    >
      {Array.from({ length: RULER_TICKS }, (_, i) => {
        const lit = i < litCount
        const major = i % 12 === 0 || i === RULER_TICKS - 1
        return (
          <span
            key={i}
            style={{
              height: major ? 9 : 6,
              borderRadius: 1,
              background: lit
                ? over
                  ? 'var(--stop)'
                  : 'var(--ok)'
                : major
                  ? 'var(--ink-muted)'
                  : 'color-mix(in srgb, var(--ink-muted) 28%, transparent)',
              opacity: lit ? 1 : major ? 0.5 : 0.7,
              transition:
                'background-color 180ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1)), opacity 180ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1))',
            }}
          />
        )
      })}
    </div>
  )
}

function CheckRow({
  ok,
  pending = false,
  label,
  value,
  valueColor,
}: {
  ok: boolean
  pending?: boolean
  label: string
  value?: string
  valueColor?: string
}) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '16px minmax(0, 1fr) auto',
        alignItems: 'center',
        columnGap: 8,
        minHeight: 24,
        fontSize: 12.5,
        lineHeight: 1.35,
      }}
    >
      {pending ? (
        <span
          aria-hidden
          style={{
            width: 12,
            height: 12,
            borderRadius: 'var(--gr-r-pill)',
            border: '1.5px solid var(--ink-subtle)',
            borderTopColor: 'var(--ink)',
            animation: 'spin 0.8s linear infinite',
            justifySelf: 'center',
          }}
        />
      ) : ok ? (
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" style={{ color: 'var(--ok)' }} aria-hidden>
          <path d="M3.2 8.4 6.5 11.5 12.8 4.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : (
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" style={{ color: 'var(--stop)' }} aria-hidden>
          <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2.5 2" />
        </svg>
      )}
      <span style={{ color: ok ? 'var(--ink-muted)' : 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {label}
      </span>
      {value && (
        <span
          style={{
            fontSize: 12,
            fontVariantNumeric: 'tabular-nums',
            color: valueColor ?? 'var(--ink-muted)',
            whiteSpace: 'nowrap',
          }}
        >
          {value}
        </span>
      )}
    </div>
  )
}

function EditIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M12 20h9" strokeLinecap="round" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" strokeLinejoin="round" />
    </svg>
  )
}

function deriveTitle(text: string, fallback: string): string {
  const firstLine =
    text
      .split('\n')
      .map((l) => l.trim())
      .find(Boolean) ?? ''
  if (!firstLine) return fallback || 'Untitled draft'
  if (firstLine.length <= 64) return firstLine
  return `${firstLine.slice(0, 62).trimEnd()}…`
}

function initialsOf(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('') || 'CL'
  )
}

function formatEventLabel(ev: PostEvent, service: string): string {
  switch (ev.kind) {
    case 'drafted':
      return `Drafted by ${ev.actor}`
    case 'edited':
      return `Edited by ${ev.actor}`
    case 'sent':
      return 'Sent for client review'
    case 'commented':
      return `Commented by ${ev.actor}`
    case 'approved':
      return `Approved by ${ev.actor}`
    case 'promoted':
      return 'Scheduled in Buffer'
    case 'pulled':
      return `Pulled by ${ev.actor}`
    case 'published':
      return `Published on ${platform(service).label}`
  }
}

function fmtDateTime(iso: string, tz: string | undefined, fallback = ''): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return fallback
  try {
    const day = d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: tz })
    const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: tz })
    return `${day}, ${time}`
  } catch {
    const day = d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
    const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
    return `${day}, ${time}`
  }
}

const ICON_BTN: React.CSSProperties = {
  width: 28,
  height: 28,
  borderRadius: 'var(--gr-r-ctl)',
  border: 0,
  background: 'var(--gr-lift-2)',
  boxShadow: 'inset 0 0 0 1px var(--line)',
  color: 'var(--ink-muted)',
  display: 'grid',
  placeItems: 'center',
  padding: 0,
  lineHeight: 1,
}
