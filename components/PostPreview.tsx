'use client'

import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { platform } from '@/lib/platforms'
import { isVideoUrl } from '@/lib/media-kind'

/**
 * A real preview rendered on Gestalt's card surface (`--surface-2`) with
 * platform-authentic header/footer micro-chrome and channel-timezone timestamps.
 */
export default function PostPreview({
  service,
  channelName,
  text,
  imageUrl,
  dueAt,
  timeZone,
  expandable = false,
}: {
  service: string
  channelName: string
  text: string
  imageUrl?: string
  dueAt: string
  /** The channel's timezone, so the preview clock matches the schedule. */
  timeZone?: string
  /** Clamp long copy to 4 lines with an accessible "… more / Show less" toggle. */
  expandable?: boolean
}) {
  const key = service.toLowerCase().replace(/[\s-]/g, '')
  const label = platform(service).label
  const handle = channelName.toLowerCase().replace(/\s+/g, '') || 'channel'
  const stamp = formatStamp(dueAt, timeZone)

  if (key === 'instagram') {
    return (
      <div style={{ ...CARD, padding: 0, overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px' }}>
          <Avatar size={32} name={channelName} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={AUTHOR_NAME}>{handle}</div>
            <div style={META_SUB}>Original audio · {stamp}</div>
          </div>
          <Dots />
        </div>

        <div style={{ padding: '0 14px' }}>
          {imageUrl ? (
            <CardMedia url={imageUrl} />
          ) : (
            <div style={EMPTY_MEDIA}>
              <span style={{ fontSize: 12, color: 'var(--ink-subtle)' }}>No visual yet</span>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '10px 14px 6px' }}>
          <Heart />
          <Bubble />
          <Send />
          <span style={{ flex: 1 }} />
          <Bookmark />
        </div>

        <div style={{ padding: '0 14px 14px' }}>
          <ExpandableText
            text={text}
            expandable={expandable}
            prefix={<b style={{ fontWeight: 600, color: 'var(--ink)', marginRight: 6 }}>{handle}</b>}
            style={{ ...BODY_TEXT, fontSize: 13 }}
          />
        </div>
      </div>
    )
  }

  if (key === 'twitter' || key === 'x' || key === 'bluesky' || key === 'threads') {
    const isThreads = key === 'threads'
    return (
      <div style={{ ...CARD, display: 'flex', gap: 10 }}>
        <Avatar size={36} name={channelName} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 13.5, flexWrap: 'wrap' }}>
            <span style={AUTHOR_NAME}>{isThreads ? handle : channelName}</span>
            {!isThreads && <span style={META_SUB}>@{handle}</span>}
            <span style={META_SUB}>·</span>
            <span style={META_SUB}>{stamp}</span>
          </div>
          <ExpandableText
            text={text}
            expandable={expandable}
            style={{ ...BODY_TEXT, marginTop: 4 }}
          />
          {imageUrl && (
            <div style={{ marginTop: 10 }}>
              <CardMedia url={imageUrl} />
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', maxWidth: 230, marginTop: 12 }}>
            <Small icon="reply" />
            <Small icon="repost" />
            <Small icon="like" />
            <Small icon="share" />
          </div>
        </div>
      </div>
    )
  }

  if (key === 'linkedin') {
    return (
      <div style={{ ...CARD, padding: 0, overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '14px 14px 0' }}>
          <Avatar size={36} name={channelName} square />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={AUTHOR_NAME}>{channelName}</div>
            <div style={META_SUB}>Company · {stamp}</div>
          </div>
          <Dots />
        </div>
        <div style={{ padding: '10px 14px 12px' }}>
          <ExpandableText text={text} expandable={expandable} style={BODY_TEXT} />
        </div>
        {imageUrl && (
          <div style={{ padding: '0 14px 12px' }}>
            <CardMedia url={imageUrl} />
          </div>
        )}
        <div
          style={{
            display: 'flex',
            gap: 4,
            borderTop: '1px solid var(--line)',
            padding: '6px 8px',
          }}
        >
          {['Like', 'Comment', 'Repost', 'Send'].map((act) => (
            <span
              key={act}
              style={{
                flex: 1,
                textAlign: 'center',
                fontSize: 12,
                fontWeight: 600,
                color: 'var(--ink-muted)',
                padding: '6px 0',
              }}
            >
              {act}
            </span>
          ))}
        </div>
      </div>
    )
  }

  // No dedicated renderer: say so rather than inventing a network's chrome.
  return (
    <div style={{ ...CARD, display: 'flex', gap: 10 }}>
      <Avatar size={36} name={channelName} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
          {label} preview is not modelled yet · {stamp}
        </div>
        <ExpandableText text={text} expandable={expandable} style={{ ...BODY_TEXT, marginTop: 4 }} />
        {imageUrl && (
          <div style={{ marginTop: 10 }}>
            <CardMedia url={imageUrl} />
          </div>
        )}
      </div>
    </div>
  )
}

function ExpandableText({
  text,
  expandable,
  prefix,
  style,
}: {
  text: string
  expandable: boolean
  prefix?: ReactNode
  style?: CSSProperties
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [expanded, setExpanded] = useState(false)
  const [overflows, setOverflows] = useState(false)

  useEffect(() => {
    if (!expandable) {
      setOverflows(false)
      return
    }
    const el = ref.current
    if (!el || expanded) return

    const measure = () => {
      setOverflows(el.scrollHeight > el.clientHeight + 1)
    }
    measure()

    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [text, expandable, expanded])

  const clamped = expandable && !expanded

  return (
    <div>
      <div
        ref={ref}
        style={{
          ...style,
          ...(clamped
            ? {
                display: '-webkit-box',
                WebkitLineClamp: 4,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }
            : {}),
        }}
      >
        {prefix}
        {text}
      </div>
      {expandable && (overflows || expanded) && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          style={{
            marginTop: 4,
            padding: 0,
            border: 0,
            background: 'none',
            color: 'var(--ink-muted)',
            fontSize: 12,
            fontWeight: 500,
            lineHeight: 1.4,
            cursor: 'pointer',
          }}
        >
          {expanded ? 'Show less' : '… more'}
        </button>
      )}
    </div>
  )
}

function CardMedia({ url }: { url: string }) {
  const mediaStyle: CSSProperties = {
    width: '100%',
    display: 'block',
    aspectRatio: '3 / 2',
    objectFit: 'cover',
    borderRadius: 'var(--gr-r-in, 5px)',
    background: 'var(--gr-well)',
    boxShadow: 'inset 0 0 0 1px var(--line)',
  }
  if (isVideoUrl(url)) {
    return <video src={url} controls muted playsInline style={mediaStyle} />
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt="" style={mediaStyle} />
}

function Avatar({ size, name, square = false }: { size: number; name: string; square?: boolean }) {
  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('') || 'GR'
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: square ? 'var(--gr-r-in, 5px)' : 'var(--gr-r-pill, 999px)',
        background: 'var(--gr-lift-3)',
        boxShadow: 'inset 0 0 0 1px var(--line-2)',
        color: 'var(--ink)',
        display: 'grid',
        placeItems: 'center',
        fontSize: Math.round(size * 0.34),
        fontWeight: 600,
        letterSpacing: '0.02em',
        flex: '0 0 auto',
      }}
    >
      {initials}
    </div>
  )
}

function formatStamp(dueAt: string, timeZone?: string): string {
  const when = new Date(dueAt)
  if (Number.isNaN(when.getTime())) return 'Scheduled'
  try {
    const d = when.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone })
    const t = when.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone })
    return `${d} · ${t}`
  } catch {
    const d = when.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
    const t = when.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
    return `${d} · ${t}`
  }
}

function Dots() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" style={{ color: 'var(--ink-subtle)' }} aria-hidden>
      <circle cx="5" cy="12" r="1.7" />
      <circle cx="12" cy="12" r="1.7" />
      <circle cx="19" cy="12" r="1.7" />
    </svg>
  )
}

function Heart() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" style={{ color: 'var(--ink-muted)' }} aria-hidden>
      <path d="M12 21s-7.5-4.6-7.5-9.6A4.4 4.4 0 0 1 12 8.4a4.4 4.4 0 0 1 7.5 3c0 5-7.5 9.6-7.5 9.6Z" />
    </svg>
  )
}

function Bubble() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" style={{ color: 'var(--ink-muted)' }} aria-hidden>
      <path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-3.8-.9L3 21l1.9-5.1A8.4 8.4 0 0 1 12 3.1a8.4 8.4 0 0 1 9 8.4Z" />
    </svg>
  )
}

function Send() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" style={{ color: 'var(--ink-muted)' }} aria-hidden>
      <path d="M22 2 11 13" />
      <path d="M22 2 15 22l-4-9-9-4 20-7Z" />
    </svg>
  )
}

function Bookmark() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" style={{ color: 'var(--ink-muted)' }} aria-hidden>
      <path d="M19 21 12 16l-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2Z" />
    </svg>
  )
}

function Small({ icon }: { icon: 'reply' | 'repost' | 'like' | 'share' }) {
  const d =
    icon === 'reply'
      ? 'M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-3.8-.9L3 21l1.9-5.1A8.4 8.4 0 0 1 12 3.1a8.4 8.4 0 0 1 9 8.4Z'
      : icon === 'repost'
        ? 'M17 1l4 4-4 4M3 11V9a4 4 0 0 1 4-4h14M7 23l-4-4 4-4M21 13v2a4 4 0 0 1-4 4H3'
        : icon === 'like'
          ? 'M12 21s-7.5-4.6-7.5-9.6A4.4 4.4 0 0 1 12 8.4a4.4 4.4 0 0 1 7.5 3c0 5-7.5 9.6-7.5 9.6Z'
          : 'M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v14'
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" style={{ color: 'var(--ink-subtle)' }} aria-hidden>
      <path d={d} />
    </svg>
  )
}

const CARD: CSSProperties = {
  background: 'var(--surface-2)',
  borderRadius: 'var(--gr-r-card, 12px)',
  boxShadow: 'inset 0 0 0 1px var(--line), inset 0 1px 0 var(--gr-hi)',
  padding: 14,
  color: 'var(--ink)',
}

const AUTHOR_NAME: CSSProperties = {
  fontSize: 13.5,
  fontWeight: 600,
  color: 'var(--ink)',
  lineHeight: 1.3,
}

const META_SUB: CSSProperties = {
  fontSize: 12,
  fontWeight: 400,
  color: 'var(--ink-muted)',
  lineHeight: 1.35,
}

const BODY_TEXT: CSSProperties = {
  fontSize: 14,
  lineHeight: 1.45,
  color: 'var(--ink)',
  whiteSpace: 'pre-wrap',
  overflowWrap: 'anywhere',
}

const EMPTY_MEDIA: CSSProperties = {
  width: '100%',
  height: 72,
  display: 'grid',
  placeItems: 'center',
  background: 'var(--gr-well)',
  border: '1px dashed var(--line-2)',
  borderRadius: 'var(--gr-r-in, 5px)',
}
