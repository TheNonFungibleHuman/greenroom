'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import PlatformIcon from '@/components/PlatformIcon'
import Logo from '@/components/Logo'
import MonthCalendarGrid, { type CalendarItem, type CalendarTone } from '@/components/MonthCalendarGrid'
import PostPreview from '@/components/PostPreview'
import ThemeSwitcher from '@/components/ThemeSwitcher'
import Tour from '@/components/Tour'
import { CLIENT_TOUR_KEY, clientLinkTour } from '@/lib/tour'
import { platform } from '@/lib/platforms'
import { isVideoUrl } from '@/lib/media-kind'
import type { PostEvent } from '@/lib/audit'
import { toast } from '@yusufceng1z/ding-react'

type SharedPost = {
  id: string
  channelId: string
  service: string
  channelName: string
  dueAt: string
  text: string
  pillar?: string
  limit: number
  chars: number
  contentItemId?: string
  imageUrl?: string
}

type Note = { id: string; text: string; authorName: string; authorRole?: 'client' | 'owner'; createdAt: string }

type Data = {
  orgName: string
  owner: string
  demo: boolean
  /** The version of the share this page is showing. */
  ts?: number
  posts: SharedPost[]
  threads: Record<string, Note[]>
  audit?: Record<string, PostEvent[]>
  /** Post ids already approved. The demo keeps these on the server. */
  approved?: string[]
}

type ViewMode = 'list' | 'calendar'
type InspectorTab = 'preview' | 'notes' | 'history'
type PostStatus = 'approved' | 'waiting' | 'missed'

const TABS: Array<{ id: InspectorTab; label: string }> = [
  { id: 'preview', label: 'Preview' },
  { id: 'notes', label: 'Notes' },
  { id: 'history', label: 'History' },
]
const REVIEWER_NAME_KEY = 'gr-review-name'
const POLL_INTERVAL_MS = 30_000

function monogram(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return 'GR'
  const letters = words.length === 1 ? words[0].slice(0, 2) : words[0][0] + words[words.length - 1][0]
  return letters.toUpperCase()
}

function fmtTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

function fmtDay(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
}

function fmtCompactDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
}

function fmtStamp(iso: string): string {
  const d = new Date(iso)
  return `${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}, ${fmtTime(iso)}`
}

function toLocalDayKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function localDayKey(iso: string): string {
  return toLocalDayKey(new Date(iso))
}

function splitHookAndExcerpt(text: string): { hook: string; excerpt: string } {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
  if (lines.length === 0) return { hook: 'Untitled post', excerpt: '' }
  if (lines.length > 1) {
    return { hook: lines[0], excerpt: lines.slice(1).join(' ') }
  }
  const single = lines[0]
  if (single.length <= 68) return { hook: single, excerpt: '' }
  const sentenceMatch = single.match(/^(.{18,72}?[.!?])\s+([\s\S]+)$/)
  if (sentenceMatch) return { hook: sentenceMatch[1], excerpt: sentenceMatch[2] }
  const cut = single.lastIndexOf(' ', 64)
  const idx = cut > 24 ? cut : 64
  return { hook: `${single.slice(0, idx)}…`, excerpt: single.slice(idx).trim() }
}

function describeEvent(ev: PostEvent): { title: string; detail?: string } {
  switch (ev.kind) {
    case 'drafted':
      return { title: `${ev.actor} drafted this post`, detail: ev.detail }
    case 'edited':
      return { title: `${ev.actor} edited the copy`, detail: ev.detail }
    case 'sent':
      return { title: `${ev.actor} sent for review`, detail: ev.detail }
    case 'commented':
      return { title: `${ev.actor} left a note`, detail: ev.detail }
    case 'approved':
      return {
        title: `Approved by ${ev.actor}`,
        detail: ev.detail && ev.detail !== 'Approved' ? ev.detail : undefined,
      }
    case 'promoted':
      return { title: ev.detail || `Scheduled by ${ev.actor}` }
    case 'pulled':
      return { title: ev.detail || `Removed from schedule by ${ev.actor}` }
    case 'published':
      return { title: ev.detail || 'Published' }
  }
}

function StatusGlyph({ status }: { status: PostStatus }) {
  if (status === 'approved') {
    return (
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" style={{ flex: '0 0 auto' }}>
        <circle cx="8" cy="8" r="7" fill="var(--ok)" />
        <path
          d="M5 8.2 7 10.2 11.2 6"
          stroke="var(--ok-ink)"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    )
  }
  if (status === 'missed') {
    return (
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" style={{ flex: '0 0 auto' }}>
        <circle cx="8" cy="8" r="6.25" stroke="var(--stop)" strokeWidth="1.5" strokeDasharray="2.5 2" />
        <path d="M5.5 8h5" stroke="var(--stop)" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    )
  }
  return <span className="lamp lamp-wait" aria-hidden="true" />
}

/**
 * The client's review workspace (`/r/[token]`).
 *
 * A standalone Gestalt surface for external reviewers: chronological running-order
 * schedule or month grid on the left, and a persistent 432px broadcast inspector on
 * the right with Preview, Notes, and real per-post History tabs.
 */
export default function ReviewClient({ token, initialData }: { token: string; initialData?: Data }) {
  const [data, setData] = useState<Data | null>(() => initialData ?? null)
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<string | null>(() => initialData?.posts[0]?.id ?? null)
  const [view, setView] = useState<ViewMode>('list')
  const [activeTab, setActiveTab] = useState<InspectorTab>('preview')
  const [note, setNote] = useState('')
  const [reviewerName, setReviewerName] = useState('')
  const [hasSentNote, setHasSentNote] = useState(false)
  const [editingName, setEditingName] = useState(false)
  const [busyAction, setBusyAction] = useState<'comment' | 'approve' | null>(null)
  const busy = busyAction !== null
  const [tourOpen, setTourOpen] = useState(false)
  const [cursor, setCursor] = useState(() => {
    if (initialData && initialData.posts.length > 0) {
      const upcoming = initialData.posts.find((p) => Date.parse(p.dueAt) >= Date.now()) ?? initialData.posts[0]
      return new Date(upcoming.dueAt)
    }
    return new Date()
  })
  const [calDirection, setCalDirection] = useState<-1 | 0 | 1>(0)
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null)

  const approvedKey = `gr-approved-${token}`
  const [approved, setApproved] = useState<Set<string>>(() => {
    const initial = initialData?.approved ?? []
    try {
      const raw = localStorage.getItem(approvedKey)
      const local = raw ? (JSON.parse(raw) as string[]) : []
      return new Set<string>([...local, ...initial])
    } catch {
      return new Set<string>(initial)
    }
  })

  const noteRef = useRef<HTMLTextAreaElement>(null)
  const inspectorRef = useRef<HTMLElement>(null)
  const tabRefs = useRef<Record<InspectorTab, HTMLButtonElement | null>>({
    preview: null,
    notes: null,
    history: null,
  })
  const dataRef = useRef<Data | null>(initialData ?? null)
  const cursorPinnedRef = useRef(Boolean(initialData && initialData.posts.length > 0))
  const hydratedRef = useRef(Boolean(initialData))
  const tourCheckedRef = useRef(false)

  useEffect(() => {
    dataRef.current = data
  }, [data])

  useEffect(() => {
    try {
      const savedName = localStorage.getItem(REVIEWER_NAME_KEY)
      if (savedName) setReviewerName(savedName)
    } catch {
      /* storage may be blocked */
    }
  }, [])

  useEffect(() => {
    if (!data || tourCheckedRef.current) return
    tourCheckedRef.current = true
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

  function relaunchTour() {
    try {
      localStorage.removeItem(CLIENT_TOUR_KEY)
    } catch {
      /* storage may be blocked; the tour still opens */
    }
    setActiveTab('preview')
    setTourOpen(true)
  }

  const load = useCallback(async () => {
    const res = await fetch(`/api/review/${token}`, { cache: 'no-store' })
    const body = await res.json()
    if (!res.ok) {
      setError(body?.error ?? 'This link did not open.')
      return
    }
    const next = body as Data
    setData(next)
    setSelected((s) => (s && next.posts.some((p) => p.id === s) ? s : next.posts[0]?.id ?? null))
    if (!cursorPinnedRef.current && next.posts.length > 0) {
      const upcoming = next.posts.find((p) => Date.parse(p.dueAt) >= Date.now()) ?? next.posts[0]
      setCursor(new Date(upcoming.dueAt))
      cursorPinnedRef.current = true
    }
    if (Array.isArray(next.approved)) {
      const fromServer = next.approved
      setApproved((local) => {
        const merged = new Set<string>([...local, ...fromServer])
        try {
          localStorage.setItem(approvedKey, JSON.stringify([...merged]))
        } catch {
          /* ignore storage failures */
        }
        return merged
      })
    }
  }, [token, approvedKey])

  useEffect(() => {
    if (hydratedRef.current) {
      hydratedRef.current = false
      return
    }
    load().catch(() => setError('This link did not open. Check the address and try again.'))
  }, [load])

  // Keep the 30s ?light=1 poll stable across data updates using a ref for latest state.
  useEffect(() => {
    const tick = async () => {
      if (document.hidden) return
      try {
        const res = await fetch(`/api/review/${token}?light=1`, { cache: 'no-store' })
        if (!res.ok) return
        const light = (await res.json()) as { ts?: number; approved?: string[] }
        if (Array.isArray(light.approved) && light.approved.length > 0) {
          setApproved((prev) => {
            const incoming = light.approved!
            if (incoming.every((id) => prev.has(id))) return prev
            return new Set([...prev, ...incoming])
          })
        }
        const current = dataRef.current
        if (!current || (light.ts && light.ts !== current.ts)) {
          await load()
        }
      } catch {
        /* a missed poll is not worth a message */
      }
    }

    const timer = window.setInterval(tick, POLL_INTERVAL_MS)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [load, token])

  const sortedPosts = useMemo(
    () => [...(data?.posts ?? [])].sort((a, b) => a.dueAt.localeCompare(b.dueAt)),
    [data],
  )

  const post = sortedPosts.find((p) => p.id === selected) ?? null
  const thread = post ? (data?.threads[post.id] ?? []) : []
  const history = post ? (data?.audit?.[post.id] ?? []) : []

  const groupedDays = useMemo(() => {
    const groups: Array<{ key: string; date: Date; posts: SharedPost[] }> = []
    const byKey = new Map<string, { key: string; date: Date; posts: SharedPost[] }>()
    for (const p of sortedPosts) {
      const key = localDayKey(p.dueAt)
      let group = byKey.get(key)
      if (!group) {
        group = { key, date: new Date(p.dueAt), posts: [] }
        byKey.set(key, group)
        groups.push(group)
      }
      group.posts.push(p)
    }
    return groups
  }, [sortedPosts])

  const todayKey = toLocalDayKey(new Date())
  const totalCount = sortedPosts.length
  const approvedCount = sortedPosts.filter((p) => approved.has(p.id)).length

  const calendarItems: CalendarItem[] = useMemo(
    () =>
      sortedPosts.map((p) => {
        const st: PostStatus = approved.has(p.id)
          ? 'approved'
          : Date.parse(p.dueAt) < Date.now()
            ? 'missed'
            : 'waiting'
        const tone: CalendarTone =
          st === 'approved' ? 'approved' : st === 'missed' ? 'missed' : 'waiting'
        const statusLabel =
          st === 'approved' ? 'Approved' : st === 'missed' ? 'Missed' : 'Waiting'
        return {
          id: p.id,
          dayKey: localDayKey(p.dueAt),
          timeLabel: fmtTime(p.dueAt),
          service: p.service,
          channelName: p.channelName,
          title: splitHookAndExcerpt(p.text).hook,
          tone,
          statusLabel,
        }
      }),
    [sortedPosts, approved],
  )

  const cadenceSummary = useMemo(() => {
    let approvedN = 0
    let waitingN = 0
    let missedN = 0
    for (const item of calendarItems) {
      if (item.tone === 'approved') approvedN += 1
      else if (item.tone === 'missed') missedN += 1
      else waitingN += 1
    }
    const badges: Array<{ label: string; tone: CalendarTone }> = []
    if (approvedN > 0) badges.push({ label: `${approvedN} approved`, tone: 'approved' })
    if (waitingN > 0) badges.push({ label: `${waitingN} waiting`, tone: 'waiting' })
    if (missedN > 0) badges.push({ label: `${missedN} missed`, tone: 'missed' })
    return {
      total: calendarItems.length,
      badges,
    }
  }, [calendarItems])

  function statusFor(p: SharedPost): PostStatus {
    if (approved.has(p.id)) return 'approved'
    if (Date.parse(p.dueAt) < Date.now()) return 'missed'
    return 'waiting'
  }

  function selectPost(postId: string) {
    setSelected(postId)
    const target = sortedPosts.find((p) => p.id === postId)
    if (target) setSelectedDayKey(localDayKey(target.dueAt))
    if (typeof window !== 'undefined' && window.innerWidth <= 1039) {
      requestAnimationFrame(() => {
        const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
        inspectorRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
      })
    }
  }

  function handleNameChange(value: string) {
    setReviewerName(value)
    try {
      localStorage.setItem(REVIEWER_NAME_KEY, value)
    } catch {
      /* storage may be blocked */
    }
  }

  function openNotesComposer() {
    setActiveTab('notes')
    requestAnimationFrame(() => {
      noteRef.current?.focus()
    })
  }

  function handleTabKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    const idx = TABS.findIndex((t) => t.id === activeTab)
    let nextIdx = -1
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % TABS.length
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + TABS.length) % TABS.length
    else if (e.key === 'Home') nextIdx = 0
    else if (e.key === 'End') nextIdx = TABS.length - 1
    if (nextIdx === -1) return
    e.preventDefault()
    const target = TABS[nextIdx].id
    setActiveTab(target)
    tabRefs.current[target]?.focus()
  }

  async function send(kind: 'comment' | 'approve') {
    if (!post) return
    const actorLabel = reviewerName.trim() || 'Client'
    const commentText = note.trim()
    if (kind === 'comment' && !commentText) return

    const tempId = `local-note-${Date.now()}`
    const tempAuditId = `local-audit-${Date.now()}`
    const nowIso = new Date().toISOString()
    const wasApproved = approved.has(post.id)

    // Optimistic update: render the note or approval immediately and roll back only on error.
    if (kind === 'comment') {
      const optimisticNote: Note = {
        id: tempId,
        text: commentText,
        authorName: actorLabel,
        authorRole: 'client',
        createdAt: nowIso,
      }
      const optimisticEvent: PostEvent = {
        id: tempAuditId,
        postId: post.id,
        kind: 'commented',
        actor: actorLabel,
        actorRole: 'client',
        detail: commentText,
        at: nowIso,
      }
      setNote('')
      setHasSentNote(true)
      setEditingName(false)
      setData((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          threads: {
            ...prev.threads,
            [post.id]: [...(prev.threads[post.id] ?? []), optimisticNote],
          },
          audit: {
            ...(prev.audit ?? {}),
            [post.id]: [optimisticEvent, ...(prev.audit?.[post.id] ?? [])],
          },
        }
      })
    } else if (kind === 'approve' && !wasApproved) {
      setApproved((prev) => new Set([...prev, post.id]))
    }

    setBusyAction(kind)
    try {
      const res = await fetch(`/api/review/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: kind,
          postId: post.id,
          text: kind === 'comment' ? commentText : undefined,
          clientName: actorLabel,
        }),
      })

      const raw = await res.text()
      let body: {
        ok?: boolean
        approved?: boolean
        stored?: boolean
        message?: string
        error?: string
        simulated?: boolean
        scheduled?: boolean
        noteId?: string
      } | null = null
      try {
        body = raw ? JSON.parse(raw) : null
      } catch {
        body = null
      }

      if (kind === 'comment') {
        const saved = res.ok ? body?.ok !== false || body?.stored === true : body?.stored === true
        if (!saved) {
          throw new Error(body?.message ?? body?.error ?? `That did not go through (${res.status}). Try again.`)
        }
        if (body?.noteId) {
          setData((prev) => {
            if (!prev) return prev
            return {
              ...prev,
              threads: {
                ...prev.threads,
                [post.id]: (prev.threads[post.id] ?? []).map((n) =>
                  n.id === tempId ? { ...n, id: body!.noteId! } : n,
                ),
              },
            }
          })
        }
        setNote('')
        if (body?.ok === false && body?.stored) {
          toast.info('Note saved for the team.')
        } else {
          toast.success(
            body?.simulated ? 'Note saved on this post.' : `Note sent — ${data?.owner ?? 'the team'} has it.`,
          )
        }
        await load().catch(() => null)
      } else {
        // Approval is recorded in Greenroom's store even if live scheduling returns ok: false
        // with approved: true; honor the recorded approval instead of showing a false error.
        const wasApproved = res.ok && (body?.approved === true || body?.ok !== false)
        if (!wasApproved) {
          throw new Error(body?.message ?? body?.error ?? `That did not go through (${res.status}). Try again.`)
        }

        setApproved((a) => {
          const next = new Set(a).add(post.id)
          try {
            localStorage.setItem(approvedKey, JSON.stringify([...next]))
          } catch {
            /* the page still shows it for this visit */
          }
          return next
        })

        const nowIso = new Date().toISOString()
        const optimisticEvent: PostEvent = {
          id: `local-audit-${Date.now()}`,
          postId: post.id,
          kind: 'approved',
          actor: actorLabel,
          actorRole: 'client',
          detail: 'Approved',
          at: nowIso,
        }
        setData((prev) => {
          if (!prev) return prev
          return {
            ...prev,
            audit: {
              ...(prev.audit ?? {}),
              [post.id]: [optimisticEvent, ...(prev.audit?.[post.id] ?? [])],
            },
          }
        })

        if (body?.ok === false || body?.scheduled === false) {
          toast.info('Approved — saved for the team to schedule.')
        } else if (body?.simulated) {
          toast.success('Approved — added to the schedule.')
        } else {
          toast.success(`Approved — scheduled for ${fmtDay(post.dueAt)} at ${fmtTime(post.dueAt)}.`)
        }
      }
    } catch (e) {
      if (kind === 'comment') {
        setNote(commentText)
        setData((prev) => {
          if (!prev) return prev
          return {
            ...prev,
            threads: {
              ...prev.threads,
              [post.id]: (prev.threads[post.id] ?? []).filter((n) => n.id !== tempId),
            },
            audit: {
              ...(prev.audit ?? {}),
              [post.id]: (prev.audit?.[post.id] ?? []).filter((ev) => ev.id !== tempAuditId),
            },
          }
        })
      } else if (kind === 'approve' && !wasApproved) {
        setApproved((prev) => {
          const next = new Set(prev)
          next.delete(post.id)
          return next
        })
      }
      toast.error((e as Error).message)
    } finally {
      setBusyAction(null)
    }
  }

  if (error) {
    return (
      <main className="gr-rev-shell">
        <header className="gr-rev-topbar">
          <Logo size={24} withWordmark wordmarkSize={17} />
          <span className="gr-chip">Review</span>
          <div style={{ marginLeft: 'auto' }}>
            <ThemeSwitcher compact />
          </div>
        </header>
        <div style={{ flex: 1, display: 'grid', placeItems: 'center', padding: 24 }}>
          <div
            className="gr-panel"
            style={{
              maxWidth: 440,
              width: '100%',
              padding: '32px 28px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 12,
              textAlign: 'center',
            }}
          >
            <Logo size={40} />
            <h1 style={{ fontSize: 22, fontWeight: 500, letterSpacing: '-0.022em', marginTop: 4 }}>
              This link did not open
            </h1>
            <p style={{ fontSize: 14, color: 'var(--ink-muted)', lineHeight: 1.55 }}>{error}</p>
            <p style={{ fontSize: 12.5, color: 'var(--ink-muted)', lineHeight: 1.5 }}>
              Check the address or ask the team who shared it to send you the link again.
            </p>
          </div>
        </div>
        <StyleSheet />
      </main>
    )
  }

  if (!data) {
    return (
      <main className="gr-rev-shell" aria-busy="true" aria-label="Loading shared calendar">
        <header className="gr-rev-topbar">
          <div className="skeleton" style={{ height: 26, width: 180, borderRadius: 8 }} />
          <div className="skeleton" style={{ height: 24, width: 120, borderRadius: 8, marginLeft: 'auto' }} />
        </header>
        <div className="gr-rev-main">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="skeleton" style={{ height: 40, width: 240 }} />
            <div className="skeleton" style={{ height: 74 }} />
            <div className="skeleton" style={{ height: 74 }} />
            <div className="skeleton" style={{ height: 74 }} />
          </div>
          <div className="skeleton" style={{ height: 520, borderRadius: 20 }} />
        </div>
        <StyleSheet />
      </main>
    )
  }

  const orgDisplay = data.orgName && !/^my organi[sz]ation$/i.test(data.orgName) ? data.orgName : data.owner
  const monthLabel = cursor.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
  const postStatus = post ? statusFor(post) : null
  const isApproved = postStatus === 'approved'
  const isMissed = postStatus === 'missed'
  const activeTabIndex = TABS.findIndex((t) => t.id === activeTab)

  return (
    <main className="gr-rev-shell">
      <header className="gr-rev-topbar">
        <div className="gr-rev-brand">
          <Logo size={24} />
          <span
            className="gr-rev-monogram"
            aria-hidden="true"
            style={{
              background: 'var(--gr-emerald)',
              color: '#f6f3ec',
            }}
          >
            {monogram(orgDisplay)}
          </span>
          <span className="gr-rev-orgname">{orgDisplay}</span>
          <span className="gr-chip">Review</span>
        </div>

        <div className="gr-rev-top-actions">
          <span
            className="gr-chip"
            data-tone={totalCount > 0 && approvedCount === totalCount ? 'ok' : 'wait'}
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {approvedCount} of {totalCount} approved
          </span>
          <ThemeSwitcher compact />
          <button
            type="button"
            className="btn-ghost gr-rev-tour-btn"
            onClick={relaunchTour}
          >
            Take the tour
          </button>
        </div>
      </header>

      <Tour steps={clientLinkTour} open={tourOpen} onClose={closeTour} />

      <div className="gr-rev-main">
        {/* Left column: schedule list or month calendar */}
        <section className="gr-rev-left" aria-label="Shared schedule">
          <div className="gr-rev-head">
            <div className="gr-rev-title-row">
              <h1 className="gr-rev-h1">
                {view === 'calendar' ? monthLabel : 'Shared schedule'}
              </h1>
              <span className="gr-rev-count">
                {totalCount} {totalCount === 1 ? 'post' : 'posts'}
              </span>
            </div>

            <div className="gr-rev-controls">
              {view === 'calendar' && (
                <div className="gr-rev-pager" role="group" aria-label="Month navigation">
                  <button
                    type="button"
                    className="btn-ghost gr-rev-icon-btn"
                    aria-label="Previous month"
                    onClick={() => {
                      setCalDirection(-1)
                      cursorPinnedRef.current = true
                      setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))
                    }}
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    className="btn-ghost gr-rev-today-btn"
                    onClick={() => {
                      setCalDirection(0)
                      cursorPinnedRef.current = true
                      setCursor(new Date())
                    }}
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    className="btn-ghost gr-rev-icon-btn"
                    aria-label="Next month"
                    onClick={() => {
                      setCalDirection(1)
                      cursorPinnedRef.current = true
                      setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))
                    }}
                  >
                    ›
                  </button>
                </div>
              )}

              <div className="gr-seg" role="group" aria-label="Schedule view">
                <button
                  type="button"
                  aria-pressed={view === 'list'}
                  onClick={() => setView('list')}
                >
                  List
                </button>
                <button
                  type="button"
                  aria-pressed={view === 'calendar'}
                  onClick={() => setView('calendar')}
                >
                  Calendar
                </button>
              </div>
            </div>
          </div>

          <div data-tour="review-list" className="gr-rev-list-surface">
            {sortedPosts.length === 0 ? (
              <div className="card" style={{ padding: '32px 24px', textAlign: 'center' }}>
                <p style={{ fontSize: 14, color: 'var(--ink-muted)' }}>
                  Nothing is ready for review yet — check back soon.
                </p>
              </div>
            ) : view === 'list' ? (
              <div key="list" className="gr-rev-order gr-swap-in">
                {groupedDays.map((group, groupIndex) => {
                  const isToday = toLocalDayKey(group.date) === todayKey
                  const weekday = group.date.toLocaleDateString('en-GB', { weekday: 'short' })
                  const dayNum = group.date.getDate()
                  const monthShort = group.date.toLocaleDateString('en-GB', { month: 'short' })
                  return (
                    <section
                      key={group.key}
                      className="gr-rev-day"
                      data-first={groupIndex === 0 ? 'true' : 'false'}
                      aria-label={fmtDay(group.date.toISOString())}
                    >
                      <div className="gr-rev-day-label" data-today={isToday ? 'true' : 'false'}>
                        <span className="gr-rev-day-wk">{weekday}</span>
                        <span className="gr-rev-day-num">{dayNum}</span>
                        <span className="gr-rev-day-mo">{monthShort}</span>
                      </div>

                      <div className="gr-rev-day-rows" data-single={group.posts.length === 1 ? 'true' : 'false'}>
                        {group.posts.map((p) => {
                          const st = statusFor(p)
                          const isSelected = selected === p.id
                          const { hook, excerpt } = splitHookAndExcerpt(p.text)
                          const statusLabel =
                            st === 'approved' ? 'Approved' : st === 'missed' ? 'Missed' : 'Waiting'

                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => selectPost(p.id)}
                              className="gr-rev-row"
                              data-selected={isSelected ? 'true' : 'false'}
                              data-past={st === 'missed' ? 'true' : 'false'}
                              aria-pressed={isSelected}
                            >
                              <span className="gr-rev-row-time">{fmtTime(p.dueAt)}</span>

                              <span className="gr-rev-node" aria-hidden="true">
                                <PlatformIcon service={p.service} size={13} />
                              </span>

                              <span className="gr-rev-row-txt">
                                <span className="gr-rev-row-hook">{hook}</span>
                                <span className="gr-rev-row-excerpt">
                                  {excerpt || `${platform(p.service).label} · ${p.channelName}`}
                                </span>
                              </span>

                              <span className="gr-rev-row-thumb" aria-hidden="true">
                                {p.imageUrl ? (
                                  isVideoUrl(p.imageUrl) ? (
                                    <span className="gr-rev-thumb-video">Video</span>
                                  ) : (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img src={p.imageUrl} alt="" />
                                  )
                                ) : (
                                  <span className="gr-rev-thumb-empty" />
                                )}
                              </span>

                              <span className="gr-rev-row-status" data-status={st}>
                                <StatusGlyph status={st} />
                                <span className="gr-rev-status-text">{statusLabel}</span>
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    </section>
                  )
                })}
              </div>
            ) : (
              <div key="calendar" className="gr-swap-in">
                <MonthCalendarGrid
                  year={cursor.getFullYear()}
                  month={cursor.getMonth()}
                  todayKey={todayKey}
                  items={calendarItems}
                  selectedItemId={selected}
                  selectedDayKey={selectedDayKey ?? (post ? localDayKey(post.dueAt) : null)}
                  onSelectItem={(item) => selectPost(item.id)}
                  onSelectDay={(dayKey) => {
                    setSelectedDayKey(dayKey)
                    const dayPosts = sortedPosts.filter((p) => localDayKey(p.dueAt) === dayKey)
                    if (dayPosts.length > 0) {
                      const currentIdx = dayPosts.findIndex((p) => p.id === selected)
                      const nextPost = currentIdx >= 0 ? dayPosts[(currentIdx + 1) % dayPosts.length] : dayPosts[0]
                      selectPost(nextPost.id)
                    }
                  }}
                  direction={calDirection}
                  cadenceSummary={cadenceSummary}
                />
              </div>
            )}
          </div>
        </section>

        {/* Right column: 432px Gestalt Inspector */}
        <aside
          ref={inspectorRef}
          className="gr-panel gr-rev-inspector"
          aria-label="Post inspector"
        >
          {!post ? (
            <div style={{ padding: 28, color: 'var(--ink-muted)', fontSize: 14, lineHeight: 1.6 }}>
              Select a post from the schedule to preview it, leave a note, or approve it.
            </div>
          ) : (
            <>
              <div className="gr-rev-ih">
                <div className="gr-rev-ih-meta">
                  <span className="gr-rev-node" aria-hidden="true">
                    <PlatformIcon service={post.service} size={14} />
                  </span>
                  <span className="gr-rev-ih-channel">
                    {platform(post.service).label}
                    {post.channelName &&
                    post.channelName.toLowerCase() !== platform(post.service).label.toLowerCase()
                      ? ` · ${post.channelName}`
                      : ''}
                  </span>
                  <span
                    className="gr-chip"
                    data-tone={isApproved ? 'ok' : isMissed ? 'stop' : 'wait'}
                    style={{ marginLeft: 'auto' }}
                  >
                    {isApproved ? 'Approved' : isMissed ? 'Window passed' : 'Waiting for approval'}
                  </span>
                </div>

                <h2 className="gr-rev-ih-title">{splitHookAndExcerpt(post.text).hook}</h2>
                <div className="gr-rev-ih-when">
                  {fmtCompactDate(post.dueAt)}, {fmtTime(post.dueAt)}
                </div>
              </div>

              <div className="gr-rev-tabs-wrap">
                <div
                  role="tablist"
                  aria-label="Post details"
                  className="gr-seg gr-rev-tabs"
                  onKeyDown={handleTabKeyDown}
                  style={{ ['--tab-at' as string]: activeTabIndex }}
                >
                  {TABS.map((t) => {
                    const isSel = activeTab === t.id
                    const count =
                      t.id === 'notes' ? thread.length : t.id === 'history' ? history.length : 0
                    const tourAttr =
                      t.id === 'preview' && activeTab !== 'preview'
                        ? 'review-preview'
                        : t.id === 'notes' && activeTab !== 'notes'
                          ? 'review-notes'
                          : undefined
                    return (
                      <button
                        key={t.id}
                        ref={(el) => {
                          tabRefs.current[t.id] = el
                        }}
                        type="button"
                        role="tab"
                        id={`rev-tab-${t.id}`}
                        aria-selected={isSel}
                        aria-controls={`rev-panel-${t.id}`}
                        tabIndex={isSel ? 0 : -1}
                        data-tour={tourAttr}
                        onClick={() => setActiveTab(t.id)}
                      >
                        <span>{t.label}</span>
                        {count > 0 && <span className="gr-rev-tab-count">{count}</span>}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="gr-rev-ib">
                {activeTab === 'preview' && (
                  <div
                    role="tabpanel"
                    id="rev-panel-preview"
                    aria-labelledby="rev-tab-preview"
                    tabIndex={0}
                    data-tour="review-preview"
                    className="gr-rev-tab-panel gr-swap-in"
                  >
                    <div className="gr-rev-preview-meta">
                      {post.pillar && <span className="gr-chip">{post.pillar}</span>}
                      <span className="gr-rev-chars">
                        {post.chars.toLocaleString()} / {post.limit.toLocaleString()} chars
                      </span>
                    </div>

                    <div className="gr-rev-preview-frame">
                      <PostPreview
                        service={post.service}
                        channelName={post.channelName}
                        text={post.text}
                        imageUrl={post.imageUrl}
                        dueAt={post.dueAt}
                      />
                    </div>
                  </div>
                )}

                {activeTab === 'notes' && (
                  <div
                    role="tabpanel"
                    id="rev-panel-notes"
                    aria-labelledby="rev-tab-notes"
                    tabIndex={0}
                    data-tour="review-notes"
                    className="gr-rev-tab-panel gr-swap-in"
                  >
                    {thread.length === 0 ? (
                      <p className="gr-rev-empty-copy">
                        No notes on this post yet. Start a conversation with {data.owner || 'the team'} below.
                      </p>
                    ) : (
                      <div
                        className="gr-rev-notes-list"
                        style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
                      >
                        {thread.map((n) => {
                          const isOwner = n.authorRole === 'owner'
                          const isMine = !isOwner
                          return (
                            <article
                              key={n.id}
                              className="msg-in"
                              style={{
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: isMine ? 'flex-end' : 'flex-start',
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
                                {isOwner && (
                                  <span
                                    className="gr-rev-note-avatar"
                                    aria-hidden="true"
                                    style={{ width: 18, height: 18, fontSize: 9.5 }}
                                  >
                                    {monogram(n.authorName)}
                                  </span>
                                )}
                                <strong style={{ color: 'var(--ink-muted)', fontWeight: 600 }}>
                                  {n.authorName}
                                </strong>
                                <time dateTime={n.createdAt}>{fmtStamp(n.createdAt)}</time>
                              </div>
                              <div
                                style={{
                                  maxWidth: '85%',
                                  padding: '9px 13px',
                                  borderRadius: isMine ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                                  background: isMine ? 'var(--gr-selected)' : 'var(--gr-lift-1)',
                                  boxShadow: isMine
                                    ? 'inset 0 0 0 1px var(--line-2)'
                                    : 'inset 0 0 0 1px var(--line)',
                                  color: 'var(--ink)',
                                  fontSize: 13.5,
                                  lineHeight: 1.48,
                                  whiteSpace: 'pre-wrap',
                                  wordBreak: 'break-word',
                                }}
                              >
                                {n.text}
                              </div>
                            </article>
                          )
                        })}
                      </div>
                    )}

                    <form
                      className="gr-rev-composer"
                      onSubmit={(e) => {
                        e.preventDefault()
                        void send('comment')
                      }}
                      style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}
                    >
                      {(!hasSentNote && thread.filter((n) => n.authorRole !== 'owner').length === 0) ||
                      editingName ? (
                        <label className="gr-rev-field">
                          <span className="gr-rev-field-label">Your name</span>
                          <input
                            type="text"
                            className="gr-input"
                            value={reviewerName}
                            onChange={(e) => handleNameChange(e.target.value)}
                            placeholder="e.g. Marta Reis (optional)"
                            maxLength={60}
                          />
                        </label>
                      ) : (
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            fontSize: 12,
                            color: 'var(--ink-subtle)',
                          }}
                        >
                          <span>
                            Replying as <strong style={{ color: 'var(--ink-muted)' }}>{reviewerName.trim() || 'Client'}</strong>
                          </span>
                          <button
                            type="button"
                            onClick={() => setEditingName(true)}
                            style={{
                              background: 'none',
                              border: 0,
                              padding: 0,
                              color: 'var(--ink-subtle)',
                              textDecoration: 'underline',
                              cursor: 'pointer',
                              fontSize: 12,
                            }}
                          >
                            Change
                          </button>
                        </div>
                      )}

                      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
                        <textarea
                          ref={noteRef}
                          className="gr-input gr-rev-textarea"
                          value={note}
                          onChange={(e) => setNote(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault()
                              if (!busy && note.trim().length > 0) void send('comment')
                            }
                          }}
                          placeholder="Write a message…"
                          rows={2}
                          style={{ flex: 1, minHeight: 40, resize: 'vertical' }}
                        />
                        <button
                          type="submit"
                          className="btn"
                          disabled={busy || note.trim().length === 0}
                          aria-busy={busyAction === 'comment'}
                          style={{
                            height: 40,
                            padding: '0 16px',
                            flexShrink: 0,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 8,
                            opacity: busy || note.trim().length === 0 ? 0.55 : 1,
                          }}
                        >
                          {busyAction === 'comment' && (
                            <span
                              aria-hidden="true"
                              style={{
                                width: 14,
                                height: 14,
                                borderRadius: '50%',
                                border: '2px solid currentColor',
                                borderTopColor: 'transparent',
                                display: 'inline-block',
                                animation: 'gr-rev-spin 650ms linear infinite',
                              }}
                            />
                          )}
                          <span>{busyAction === 'comment' ? 'Sending…' : 'Send'}</span>
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {activeTab === 'history' && (
                  <div
                    role="tabpanel"
                    id="rev-panel-history"
                    aria-labelledby="rev-tab-history"
                    tabIndex={0}
                    className="gr-rev-tab-panel gr-swap-in"
                  >
                    {history.length === 0 ? (
                      <p className="gr-rev-empty-copy">
                        No activity recorded for this post yet.
                      </p>
                    ) : (
                      <ol className="gr-rev-hist">
                        {history.map((ev, idx) => {
                          const { title, detail } = describeEvent(ev)
                          return (
                            <li
                              key={ev.id}
                              className="gr-rev-hist-item"
                              data-newest={idx === 0 ? 'true' : 'false'}
                              data-kind={ev.kind}
                            >
                              <span className="gr-rev-hist-dot" aria-hidden="true" />
                              <div className="gr-rev-hist-copy">
                                <span className="gr-rev-hist-title">{title}</span>
                                {detail && <span className="gr-rev-hist-detail">{detail}</span>}
                              </div>
                              <time className="gr-rev-hist-time" dateTime={ev.at}>
                                {fmtStamp(ev.at)}
                              </time>
                            </li>
                          )
                        })}
                      </ol>
                    )}
                  </div>
                )}
              </div>

              <div className="gr-rev-tray-wrap">
                {isMissed && !isApproved && (
                  <p className="gr-rev-missed-note">
                    This scheduled time has already passed, so it cannot be approved now.
                  </p>
                )}
                <div className="gr-rev-tray" data-single={activeTab === 'notes' ? 'true' : 'false'}>
                  {activeTab !== 'notes' && (
                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={openNotesComposer}
                    >
                      Leave a note
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn"
                    data-tour="review-approve"
                    onClick={() => void send('approve')}
                    disabled={busy || isApproved || isMissed}
                  >
                    {isApproved
                      ? 'Approved'
                      : isMissed
                        ? 'Window passed'
                        : busyAction === 'approve'
                          ? 'Approving…'
                          : 'Approve post'}
                  </button>
                </div>
              </div>
            </>
          )}
        </aside>
      </div>

      <StyleSheet />
    </main>
  )
}

function StyleSheet() {
  return (
    <style>{`
      .gr-rev-shell {
        min-height: 100svh;
        display: flex;
        flex-direction: column;
        overflow-x: clip;
        background-color: var(--ground);
        color: var(--ink);
        transition: background-color 200ms ease, color 200ms ease;
      }

      .gr-rev-topbar {
        position: sticky;
        top: 0;
        z-index: 20;
        min-height: 56px;
        padding: 8px 24px;
        display: flex;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
        background: color-mix(in srgb, var(--ground) 92%, var(--surface));
        backdrop-filter: blur(10px);
        box-shadow: inset 0 -1px 0 var(--line);
        transition: background-color 200ms ease, color 200ms ease;
      }

      .gr-rev-brand {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
      }

      .gr-rev-monogram {
        width: 24px;
        height: 24px;
        border-radius: var(--gr-r-in);
        display: grid;
        place-items: center;
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.02em;
        line-height: 1;
        flex: 0 0 auto;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14);
      }

      .gr-rev-orgname {
        font-size: 14px;
        font-weight: 600;
        color: var(--ink);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        max-width: 240px;
      }

      .gr-rev-top-actions {
        margin-left: auto;
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }

      .gr-rev-tour-btn {
        font-size: 12.5px;
        padding: 7px 12px;
      }

      .gr-rev-main {
        flex: 1;
        width: 100%;
        max-width: 1440px;
        margin: 0 auto;
        padding: 20px 24px 32px;
        display: grid;
        grid-template-columns: minmax(0, 1fr) 432px;
        gap: 24px;
        align-items: start;
      }

      .gr-rev-left {
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 16px;
      }

      .gr-rev-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
      }

      .gr-rev-title-row {
        display: flex;
        align-items: baseline;
        gap: 10px;
        min-width: 0;
      }

      .gr-rev-h1 {
        font-size: var(--gr-fs-l);
        font-weight: 500;
        line-height: 1.25;
        letter-spacing: -0.022em;
      }

      .gr-rev-count {
        font-size: 13px;
        color: var(--ink-muted);
        font-variant-numeric: tabular-nums;
      }

      .gr-rev-controls {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }

      .gr-rev-pager {
        display: inline-flex;
        align-items: center;
        gap: 4px;
      }

      .gr-rev-icon-btn {
        width: 32px;
        height: 36px;
        padding: 0;
      }

      .gr-rev-today-btn {
        height: 36px;
        padding: 0 12px;
        font-size: 13px;
      }

      /* Running order list */
      .gr-rev-order {
        display: flex;
        flex-direction: column;
      }

      .gr-rev-day {
        display: grid;
        grid-template-columns: 76px minmax(0, 1fr);
        padding: 8px 0;
        box-shadow: inset 0 1px 0 var(--line);
      }

      .gr-rev-day[data-first='true'] {
        box-shadow: none;
        padding-top: 2px;
      }

      .gr-rev-day-label {
        display: flex;
        align-items: baseline;
        gap: 5px;
        padding-top: 14px;
        padding-right: 8px;
        font-variant-numeric: tabular-nums;
      }

      .gr-rev-day-wk {
        font-size: 12px;
        color: var(--ink-muted);
      }

      .gr-rev-day-num {
        font-size: 14px;
        font-weight: 600;
        color: var(--ink);
      }

      .gr-rev-day-mo {
        display: none;
        font-size: 12px;
        color: var(--ink-muted);
      }

      .gr-rev-day-label[data-today='true'] .gr-rev-day-num {
        color: var(--lamp-wait);
      }

      .gr-rev-day-rows {
        position: relative;
        display: flex;
        flex-direction: column;
        gap: 4px;
        min-width: 0;
      }

      .gr-rev-day-rows::before {
        content: '';
        position: absolute;
        left: 85.5px;
        top: 28px;
        bottom: 28px;
        width: 1px;
        background: var(--line-2);
        pointer-events: none;
      }

      .gr-rev-day-rows[data-single='true']::before {
        display: none;
      }

      .gr-rev-row {
        position: relative;
        z-index: 1;
        width: 100%;
        min-width: 0;
        border: 0;
        border-radius: var(--gr-r-card);
        padding: 12px;
        background: transparent;
        color: var(--ink);
        text-align: left;
        display: grid;
        grid-template-columns: 48px 28px minmax(0, 1fr) 48px 88px;
        align-items: center;
        column-gap: 12px;
        transition:
          background-color 200ms ease,
          color 200ms ease,
          box-shadow 150ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1)),
          transform 140ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1));
      }

      .gr-rev-row:hover {
        background: var(--gr-lift-1);
      }

      @media (hover: hover) and (pointer: fine) {
        .gr-rev-row:hover {
          transform: translateY(-1px);
        }
      }

      .gr-rev-row:active {
        transform: scale(0.97);
      }

      .gr-rev-row[data-selected='true'] {
        background: var(--gr-selected);
        box-shadow:
          inset 0 0 0 1px var(--line-2),
          inset 0 1px 0 var(--gr-hi),
          0 10px 26px color-mix(in srgb, var(--ink) 12%, transparent);
      }

      .gr-rev-row[data-past='true']:not([data-selected='true']) .gr-rev-row-time,
      .gr-rev-row[data-past='true']:not([data-selected='true']) .gr-rev-row-hook {
        color: var(--ink-muted);
      }

      .gr-rev-row-time {
        font-size: 13.5px;
        font-weight: 500;
        color: var(--ink);
        font-variant-numeric: tabular-nums;
      }

      .gr-rev-node {
        width: 28px;
        height: 28px;
        border-radius: var(--gr-r-pill);
        background: var(--solid);
        box-shadow: inset 0 0 0 1px var(--line-2);
        display: grid;
        place-items: center;
        flex: 0 0 auto;
        color: var(--ink);
        transition: background-color 200ms ease, color 200ms ease;
      }

      .gr-rev-row-txt {
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }

      .gr-rev-row-hook {
        font-size: 14px;
        font-weight: 500;
        line-height: 1.35;
        color: var(--ink);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .gr-rev-row-excerpt {
        font-size: 12px;
        line-height: 1.4;
        color: var(--ink-muted);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .gr-rev-row-thumb {
        width: 48px;
        height: 36px;
        border-radius: var(--gr-r-in);
        overflow: hidden;
        display: grid;
        place-items: center;
        flex: 0 0 auto;
      }

      .gr-rev-row-thumb img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
        box-shadow: inset 0 0 0 1px var(--line);
      }

      .gr-rev-thumb-video {
        width: 100%;
        height: 100%;
        display: grid;
        place-items: center;
        font-size: 10px;
        font-weight: 600;
        color: var(--ink-muted);
        background: var(--gr-lift-2);
        box-shadow: inset 0 0 0 1px var(--line);
        border-radius: var(--gr-r-in);
      }

      .gr-rev-thumb-empty {
        width: 100%;
        height: 100%;
        border-radius: var(--gr-r-in);
        border: 1px dashed var(--line-2);
        opacity: 0.5;
      }

      .gr-rev-row-status {
        display: inline-flex;
        align-items: center;
        justify-content: flex-end;
        gap: 7px;
        font-size: 12px;
        font-weight: 500;
        color: var(--ink);
        white-space: nowrap;
      }

      /* View & tab swap motion */
      @keyframes gr-rev-swap-in {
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

      @keyframes gr-rev-swap-in-fade {
        from {
          opacity: 0;
        }
        to {
          opacity: 1;
        }
      }

      .gr-rev-shell .gr-swap-in {
        animation: gr-rev-swap-in 180ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1)) both;
      }

      /* Right inspector */
      .gr-rev-inspector {
        position: sticky;
        top: 76px;
        height: calc(100svh - 96px);
        min-height: 500px;
        max-height: 820px;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        transition: background-color 200ms ease, color 200ms ease;
      }

      .gr-rev-ih {
        padding: 18px 20px 0;
        flex: 0 0 auto;
      }

      .gr-rev-ih-meta {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
      }

      .gr-rev-ih-channel {
        font-size: 13.5px;
        font-weight: 500;
        color: var(--ink);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .gr-rev-ih-title {
        margin-top: 12px;
        font-size: 20px;
        font-weight: 500;
        line-height: 1.3;
        letter-spacing: -0.02em;
        color: var(--ink);
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }

      .gr-rev-ih-when {
        margin-top: 4px;
        font-size: 13px;
        color: var(--ink-muted);
        font-variant-numeric: tabular-nums;
      }

      .gr-rev-tabs-wrap {
        padding: 14px 20px 0;
        flex: 0 0 auto;
      }

      .gr-rev-tabs {
        width: 100%;
        display: grid;
        grid-template-columns: repeat(3, 1fr);
      }

      .gr-rev-tabs > button {
        width: 100%;
        font-size: 13.5px;
        transition:
          color 150ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1)),
          background-color 150ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1)),
          transform 140ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1));
      }

      .gr-rev-controls .gr-seg > button,
      .gr-rev-shell .btn,
      .gr-rev-shell .btn-ghost {
        transition:
          background-color 150ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1)),
          color 150ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1)),
          opacity 140ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1)),
          box-shadow 150ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1)),
          transform 140ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1));
      }

      .gr-rev-tabs > button:active,
      .gr-rev-controls .gr-seg > button:active,
      .gr-rev-shell .btn:not(:disabled):active,
      .gr-rev-shell .btn-ghost:not(:disabled):active {
        transform: scale(0.97);
      }

      .gr-rev-tab-count {
        font-size: 11px;
        color: var(--ink-muted);
        font-variant-numeric: tabular-nums;
      }

      .gr-rev-ib {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        padding: 16px 20px 20px;
      }

      .gr-rev-tab-panel {
        display: flex;
        flex-direction: column;
        gap: 14px;
        outline: none;
      }

      .gr-rev-preview-meta {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }

      .gr-rev-chars {
        margin-left: auto;
        font-size: 12px;
        color: var(--ink-muted);
        font-variant-numeric: tabular-nums;
      }

      .gr-rev-preview-frame {
        min-width: 0;
        overflow: hidden;
        border-radius: var(--gr-r-card);
        padding: 10px;
        background: var(--gr-lift-1);
        box-shadow: inset 0 0 0 1px var(--line);
        transition: background-color 200ms ease, color 200ms ease;
      }

      .gr-rev-empty-copy {
        font-size: 13px;
        line-height: 1.55;
        color: var(--ink-muted);
      }

      .gr-rev-notes-list {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      .gr-rev-note-card {
        border-radius: var(--gr-r-card);
        padding: 12px;
        background: var(--gr-lift-1);
        box-shadow: inset 0 0 0 1px var(--line);
        display: grid;
        grid-template-columns: 28px minmax(0, 1fr);
        gap: 10px;
        align-items: start;
        transition: background-color 200ms ease, color 200ms ease;
      }

      .gr-rev-note-avatar {
        width: 28px;
        height: 28px;
        border-radius: var(--gr-r-pill);
        background: var(--gr-lift-3);
        box-shadow: inset 0 0 0 1px var(--line);
        display: grid;
        place-items: center;
        font-size: 11px;
        font-weight: 600;
        color: var(--ink);
      }

      .gr-rev-note-body {
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }

      .gr-rev-note-head {
        display: flex;
        align-items: baseline;
        gap: 8px;
        flex-wrap: wrap;
      }

      .gr-rev-note-head strong {
        font-size: 12.5px;
        font-weight: 600;
        color: var(--ink);
      }

      .gr-rev-note-head time {
        font-size: 11.5px;
        color: var(--ink-muted);
        font-variant-numeric: tabular-nums;
      }

      .gr-rev-note-body p {
        font-size: 13.5px;
        line-height: 1.5;
        color: var(--ink);
        white-space: pre-wrap;
        overflow-wrap: anywhere;
      }

      .gr-rev-composer {
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding-top: 6px;
        box-shadow: inset 0 1px 0 var(--line);
      }

      .gr-rev-field {
        display: flex;
        flex-direction: column;
        gap: 5px;
      }

      .gr-rev-field-label {
        font-size: 12px;
        font-weight: 500;
        color: var(--ink-muted);
      }

      .gr-rev-textarea {
        resize: vertical;
        min-height: 84px;
        line-height: 1.5;
      }

      /* History audit timeline */
      .gr-rev-hist {
        list-style: none;
        padding: 4px 0;
        margin: 0;
        position: relative;
        display: flex;
        flex-direction: column;
        gap: 14px;
      }

      .gr-rev-hist::before {
        content: '';
        position: absolute;
        left: 6.5px;
        top: 12px;
        bottom: 12px;
        width: 1px;
        background: var(--line-2);
      }

      .gr-rev-hist-item {
        position: relative;
        display: grid;
        grid-template-columns: 14px minmax(0, 1fr) auto;
        align-items: start;
        column-gap: 10px;
      }

      .gr-rev-hist-dot {
        width: 8px;
        height: 8px;
        margin-top: 5px;
        margin-left: 3px;
        border-radius: var(--gr-r-pill);
        background: var(--ink-muted);
        box-shadow: 0 0 0 3px var(--surface);
        transition: background-color 200ms ease, box-shadow 200ms ease;
      }

      .gr-rev-hist-item[data-newest='true'] .gr-rev-hist-dot {
        background: var(--ink);
      }

      .gr-rev-hist-item[data-newest='true'][data-kind='approved'] .gr-rev-hist-dot,
      .gr-rev-hist-item[data-newest='true'][data-kind='published'] .gr-rev-hist-dot {
        background: var(--ok);
      }

      .gr-rev-hist-copy {
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }

      .gr-rev-hist-title {
        font-size: 13px;
        font-weight: 500;
        line-height: 1.4;
        color: var(--ink);
      }

      .gr-rev-hist-detail {
        font-size: 12px;
        line-height: 1.45;
        color: var(--ink-muted);
        overflow-wrap: anywhere;
      }

      .gr-rev-hist-time {
        font-size: 11.5px;
        line-height: 1.6;
        color: var(--ink-muted);
        white-space: nowrap;
        font-variant-numeric: tabular-nums;
      }

      /* Pinned tray */
      .gr-rev-tray-wrap {
        flex: 0 0 auto;
        box-shadow: inset 0 1px 0 var(--line);
        padding: 12px 16px;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .gr-rev-missed-note {
        font-size: 12px;
        line-height: 1.45;
        color: var(--ink-muted);
      }

      .gr-rev-tray {
        display: grid;
        grid-template-columns: 1fr 1.25fr;
        gap: 8px;
      }

      .gr-rev-tray[data-single='true'] {
        grid-template-columns: 1fr;
      }

      .gr-rev-tray > button {
        min-height: 44px;
        padding: 10px 14px;
      }

      @media (max-width: 1039px) {
        .gr-rev-main {
          grid-template-columns: minmax(0, 1fr);
          padding: 16px 16px 28px;
          gap: 18px;
        }

        .gr-rev-inspector {
          position: static;
          height: auto;
          min-height: 0;
          max-height: none;
          overflow: visible;
          scroll-margin-top: 72px;
        }

        .gr-rev-ib {
          overflow: visible;
        }
      }

      @media (max-width: 640px) {
        .gr-rev-topbar {
          padding: 8px 14px;
          gap: 8px;
        }

        .gr-rev-orgname {
          max-width: 140px;
        }

        .gr-rev-top-actions {
          width: 100%;
          margin-left: 0;
          justify-content: space-between;
        }

        .gr-rev-main {
          padding: 12px 12px 24px;
          gap: 14px;
        }

        .gr-rev-day {
          grid-template-columns: minmax(0, 1fr);
          padding: 10px 0;
        }

        .gr-rev-day-label {
          padding: 0 6px 8px;
        }

        .gr-rev-day-mo {
          display: inline;
        }

        .gr-rev-day-rows::before {
          left: 69.5px;
        }

        .gr-rev-row {
          grid-template-columns: 42px 24px minmax(0, 1fr) 36px 20px;
          column-gap: 8px;
          padding: 10px 8px;
        }

        .gr-rev-node {
          width: 24px;
          height: 24px;
        }

        .gr-rev-row-thumb {
          width: 36px;
          height: 28px;
        }

        .gr-rev-status-text {
          position: absolute;
          width: 1px;
          height: 1px;
          overflow: hidden;
          clip-path: inset(50%);
          white-space: nowrap;
        }

        .gr-rev-ih {
          padding: 16px 16px 0;
        }

        .gr-rev-tabs-wrap {
          padding: 12px 16px 0;
        }

        .gr-rev-ib {
          padding: 14px 16px 16px;
        }

        .gr-rev-tray-wrap {
          padding: 12px;
        }

        .gr-rev-hist-item {
          grid-template-columns: 14px minmax(0, 1fr);
        }

        .gr-rev-hist-time {
          grid-column: 2;
          margin-top: 2px;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .gr-rev-shell .gr-swap-in {
          animation-name: gr-rev-swap-in-fade;
          animation-duration: 140ms;
          animation-timing-function: ease;
        }
      }
    `}</style>
  )
}
