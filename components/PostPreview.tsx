'use client'

import { platform } from '@/lib/platforms'
import { isVideoUrl } from '@/lib/media-kind'

/**
 * A real preview, not a stylised one.
 *
 * It is deliberately rendered on the platform's own ground rather than the app's
 * theme: the question the writer is asking is "will this look right when it is
 * posted", and a preview that inherits our dark chrome cannot answer it. The one
 * exception is a channel with no dedicated renderer, which falls back to a neutral
 * card instead of pretending to be a network.
 */
export default function PostPreview({
  service,
  channelName,
  text,
  imageUrl,
  dueAt,
  timeZone,
}: {
  service: string
  channelName: string
  text: string
  imageUrl?: string
  dueAt: string
  /** The channel's timezone, so the preview clock matches the schedule. */
  timeZone?: string
}) {
  const label = platform(service).label
  const handle = channelName.toLowerCase().replace(/\s+/g, '')
  const when = new Date(dueAt)
  const stamp = `${when.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone })} · ${when.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone })}`

  if (service === 'instagram') {
    return (
      <div style={IG.card}>
        <div style={IG.head}>
          <Avatar size={32} name={channelName} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={IG.name}>{handle}</div>
            <div style={IG.sub}>Original audio · {stamp}</div>
          </div>
          <Dots />
        </div>
        {imageUrl ? (
          isVideoUrl(imageUrl) ? (
            <video src={imageUrl} controls muted playsInline style={IG.media} />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageUrl} alt="" style={IG.media} />
          )
        ) : (
          <div style={IG.mediaEmpty}>
            <span style={{ fontSize: 12, color: '#8e8e8e' }}>No visual yet</span>
          </div>
        )}
        <div style={IG.actions}>
          <Heart /> <Bubble /> <Send /> <span style={{ flex: 1 }} /> <Bookmark />
        </div>
        <div style={IG.caption}>
          <b>{handle}</b> {text}
        </div>
      </div>
    )
  }

  if (service === 'twitter' || service === 'x' || service === 'bluesky' || service === 'threads') {
    return (
      <div style={X.card}>
        <Avatar size={40} name={channelName} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={X.meta}>
            <span style={X.name}>{channelName}</span>
            <span style={X.handle}>@{handle}</span>
            <span style={X.dot}>·</span>
            <span style={X.handle}>{stamp}</span>
          </div>
          <div style={X.text}>{text}</div>
          {imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageUrl} alt="" style={X.media} />
          )}
          <div style={X.actions}>
            <Small icon="reply" /> <Small icon="repost" /> <Small icon="like" /> <Small icon="share" />
          </div>
        </div>
      </div>
    )
  }

  if (service === 'linkedin') {
    return (
      <div style={LI.card}>
        <div style={LI.head}>
          <Avatar size={48} name={channelName} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={LI.name}>{channelName}</div>
            <div style={LI.sub}>Company · {stamp}</div>
          </div>
          <Dots />
        </div>
        <div style={LI.text}>{text}</div>
        {imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt="" style={LI.media} />
        )}
        <div style={LI.bar}>
          <span style={LI.barItem}>Like</span>
          <span style={LI.barItem}>Comment</span>
          <span style={LI.barItem}>Repost</span>
          <span style={LI.barItem}>Send</span>
        </div>
      </div>
    )
  }

  // No dedicated renderer: say so rather than inventing a network's chrome.
  return (
    <div style={{ ...X.card, background: '#fff', border: '1px solid #e6e6e6' }}>
      <Avatar size={40} name={channelName} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, color: '#536471' }}>
          {label} preview is not modelled yet — this is the text as it will post.
        </div>
        <div style={X.text}>{text}</div>
        {imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt="" style={X.media} />
        )}
      </div>
    </div>
  )
}

function Avatar({ size, name }: { size: number; name: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: '#d8d8d8',
        color: '#4a4a4a',
        display: 'grid',
        placeItems: 'center',
        fontSize: size * 0.34,
        fontWeight: 700,
        flex: '0 0 auto',
      }}
    >
      {initials}
    </div>
  )
}

function Dots() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="#666" aria-hidden>
      <circle cx="5" cy="12" r="1.7" />
      <circle cx="12" cy="12" r="1.7" />
      <circle cx="19" cy="12" r="1.7" />
    </svg>
  )
}

function Heart() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#262626" strokeWidth="1.8" aria-hidden>
      <path d="M12 21s-7.5-4.6-7.5-9.6A4.4 4.4 0 0 1 12 8.4a4.4 4.4 0 0 1 7.5 3c0 5-7.5 9.6-7.5 9.6Z" />
    </svg>
  )
}
function Bubble() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#262626" strokeWidth="1.8" aria-hidden>
      <path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-3.8-.9L3 21l1.9-5.1A8.4 8.4 0 0 1 12 3.1a8.4 8.4 0 0 1 9 8.4Z" />
    </svg>
  )
}
function Send() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#262626" strokeWidth="1.8" aria-hidden>
      <path d="M22 2 11 13" />
      <path d="M22 2 15 22l-4-9-9-4 20-7Z" />
    </svg>
  )
}
function Bookmark() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#262626" strokeWidth="1.8" aria-hidden>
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
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#536471" strokeWidth="1.8" aria-hidden>
      <path d={d} />
    </svg>
  )
}

/* Instagram renders in its own near-black on white, so the values are literal. */
const IG = {
  card: { background: '#fff', border: '1px solid #dbdbdb', borderRadius: 12, overflow: 'hidden', fontFamily: 'system-ui, sans-serif' },
  head: { display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px' },
  name: { fontSize: 13, fontWeight: 700, color: '#262626' },
  sub: { fontSize: 11, color: '#8e8e8e' },
  media: { width: '100%', display: 'block', aspectRatio: '1 / 1', objectFit: 'cover' as const },
  mediaEmpty: {
    width: '100%',
    aspectRatio: '1 / 1',
    display: 'grid',
    placeItems: 'center',
    background: '#fafafa',
    borderTop: '1px solid #efefef',
    borderBottom: '1px solid #efefef',
  },
  actions: { display: 'flex', alignItems: 'center', gap: 14, padding: '10px 12px 6px' },
  caption: { padding: '0 12px 12px', fontSize: 13, lineHeight: 1.45, color: '#262626', whiteSpace: 'pre-wrap' as const },
}

const X = {
  card: { background: '#fff', border: '1px solid #e6e6e6', borderRadius: 12, padding: '12px 14px', display: 'flex', gap: 10, fontFamily: 'system-ui, sans-serif' },
  meta: { display: 'flex', alignItems: 'center', gap: 5, fontSize: 14, flexWrap: 'wrap' as const },
  name: { fontWeight: 700, color: '#0f1419' },
  handle: { color: '#536471', fontWeight: 400 },
  dot: { color: '#536471' },
  text: { fontSize: 15, lineHeight: 1.45, color: '#0f1419', whiteSpace: 'pre-wrap' as const, marginTop: 2, overflowWrap: 'anywhere' as const },
  media: { width: '100%', borderRadius: 12, marginTop: 10, display: 'block', border: '1px solid #e6e6e6' },
  actions: { display: 'flex', gap: 44, marginTop: 12 },
}

const LI = {
  card: { background: '#fff', border: '1px solid #e0e0e0', borderRadius: 10, overflow: 'hidden', fontFamily: 'system-ui, sans-serif' },
  head: { display: 'flex', alignItems: 'flex-start', gap: 10, padding: '12px 14px 0' },
  name: { fontSize: 14, fontWeight: 700, color: '#000000e6' },
  sub: { fontSize: 12, color: '#00000099', marginTop: 1 },
  text: { padding: '10px 14px 12px', fontSize: 14, lineHeight: 1.45, color: '#000000e6', whiteSpace: 'pre-wrap' as const, overflowWrap: 'anywhere' as const },
  media: { width: '100%', display: 'block' },
  bar: { display: 'flex', gap: 4, borderTop: '1px solid #e0e0e0', padding: '6px 8px' },
  barItem: { flex: 1, textAlign: 'center' as const, fontSize: 13, fontWeight: 600, color: '#00000099', padding: '6px 0' },
}
