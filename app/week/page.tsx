'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from '@yusufceng1z/ding-react'
import { refreshThen } from '@/lib/refresh-session'
import Curtain from '@/components/Curtain'
import Tour from '@/components/Tour'
import { POST_TOUR_KEY, postTour, weekTour, weekTourKey } from '@/lib/tour'
import { readOwnerName } from '@/components/OwnerNameField'
import Rail, { RAIL_COLLAPSED_KEY, readRailCollapsed } from '@/components/Rail'
import NotificationBell from '@/components/NotificationBell'
import { type Msg, type Step } from '@/components/AgentThread'
import { type Draft } from '@/components/Preflight'
import Composer from '@/components/Composer'
import WeekStrip, {
  dateKeyInTz,
  type NowInfo,
  type OpenSlot,
  type WeekDayInfo,
} from '@/components/week/WeekStrip'
import RunningOrder from '@/components/week/RunningOrder'
import RightStage from '@/components/week/RightStage'
import { applySchedule, nextSlot, readSchedule, zonedSlot, type DayRule } from '@/lib/schedule'
import { readBrand, saveBrand, mixOf } from '@/lib/client-store'
import type { Brand } from '@/lib/data'
import type { PostEvent, PostEventKind, PostEventRole } from '@/lib/audit'
import { addDays, mondayIn, partsIn } from '@/lib/tz'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const DAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const

function readBrief() {
  try {
    const raw = localStorage.getItem('gr-brief')
    return raw ? JSON.parse(raw) : undefined
  } catch {
    return undefined
  }
}

function monogram(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return 'GR'
  const letters = words.length === 1 ? words[0].slice(0, 2) : words[0][0] + words[words.length - 1][0]
  return letters.toUpperCase()
}

export default function Week() {
  const router = useRouter()
  const [brand, setBrand] = useState<Brand | null>(null)
  const [brandStale, setBrandStale] = useState(false)
  const [brandFailed, setBrandFailed] = useState<{ message: string; retryAt?: number } | null>(null)
  const [offset, setOffsetState] = useState(0)

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get('w')
    if (fromUrl !== null) {
      const w = Number(fromUrl)
      if (Number.isFinite(w) && w >= 0) {
        setOffsetState(w)
        try {
          localStorage.setItem('gr-week-offset', String(w))
        } catch {
          /* storage may be blocked */
        }
      }
      return
    }
    try {
      const remembered = Number(localStorage.getItem('gr-week-offset') ?? '0')
      if (Number.isFinite(remembered) && remembered > 0) setOffsetState(remembered)
    } catch {
      /* storage may be blocked */
    }
  }, [])

  const setOffset = useCallback((next: number | ((o: number) => number)) => {
    setOffsetState((prev) => {
      const value = typeof next === 'function' ? next(prev) : next
      try {
        localStorage.setItem('gr-week-offset', String(value))
      } catch {
        /* storage may be blocked */
      }
      try {
        const url = new URL(window.location.href)
        if (value === 0) url.searchParams.delete('w')
        else url.searchParams.set('w', String(value))
        window.history.replaceState(null, '', url.toString())
      } catch {
        /* history API blocked */
      }
      return value
    })
  }, [])

  const [drafts, setDrafts] = useState<Draft[]>([])
  const [planning, setPlanning] = useState(false)
  const [weekReady, setWeekReady] = useState(false)

  // Broadcast desk UI state
  const [viewMode, setViewMode] = useState<'day' | 'week'>('week')
  const [selectedDay, setSelectedDay] = useState<number>(() => (new Date().getDay() + 6) % 7)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [stageMode, setStageMode] = useState<'post' | 'assistant'>('post')
  const [stageOpen, setStageOpen] = useState(false)
  const [railCollapsed, setRailCollapsed] = useState(true)
  const [animatePostSwap, setAnimatePostSwap] = useState(true)
  const keyboardStepRef = useRef(false)

  // Deep-link / notification opening state
  const [pendingPost, setPendingPost] = useState<string | null>(null)
  const [pendingCompose, setPendingCompose] = useState(false)
  const [noteFocus, setNoteFocus] = useState(false)
  const [pendingNote, setPendingNote] = useState<{ text: string; author: string; at: string } | null>(null)

  useEffect(() => {
    setRailCollapsed(readRailCollapsed())
    const onStorage = (e: StorageEvent) => {
      if (e.key === RAIL_COLLAPSED_KEY) setRailCollapsed(readRailCollapsed())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const toggleRail = useCallback(() => {
    setRailCollapsed((prev) => {
      const next = !prev
      try {
        window.localStorage.setItem(RAIL_COLLAPSED_KEY, next ? 'true' : 'false')
      } catch {
        /* storage may be blocked */
      }
      return next
    })
  }, [])

  useEffect(() => {
    const onKeyCapture = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }
      if (e.key === 'j' || e.key === 'k' || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        keyboardStepRef.current = true
        queueMicrotask(() => {
          keyboardStepRef.current = false
        })
      }
    }
    window.addEventListener('keydown', onKeyCapture, true)
    return () => window.removeEventListener('keydown', onKeyCapture, true)
  }, [])

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search)
      const fromUrl = params.get('post')
      if (fromUrl) setPendingPost(fromUrl)
      if (params.get('assistant') === '1') {
        setStageMode('assistant')
        setStageOpen(true)
      }
      if (params.get('compose') === '1') {
        setPendingCompose(true)
      }
    } catch {
      /* ignore */
    }

    const onOpen = (e: Event) => {
      const detail = (
        e as CustomEvent<{ id?: string; week?: number; note?: { text: string; author: string; at: string } }>
      ).detail
      if (!detail?.id) return
      setPendingPost(detail.id)
      setPendingNote(detail.note ?? null)
      if (typeof detail.week === 'number') setOffset(detail.week)
    }
    window.addEventListener('gr:open-post', onOpen)
    return () => window.removeEventListener('gr:open-post', onOpen)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const [composing, setComposing] = useState<Date | null>(null)
  const [editingDraft, setEditingDraft] = useState<Draft | null>(null)

  function defaultSlot(): Date {
    const first = brand?.channels[0]
    return nextSlot(first?.postingSchedule as DayRule[] | undefined, first?.timezone ?? 'UTC')
  }

  const [sent, setSent] = useState<Set<string>>(new Set())
  const [items, setItems] = useState<Record<string, string>>({})
  const [bufferPosts, setBufferPosts] = useState<Record<string, string>>({})
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)
  const [shareLink, setShareLink] = useState<string | null>(null)
  const [shareId, setShareId] = useState<string | null>(null)
  const [clientNotes, setClientNotes] = useState<
    Record<string, Array<{ id: string; authorName: string; authorRole?: 'client' | 'owner'; text: string; createdAt: string }>>
  >({})
  const [approved, setApproved] = useState<Set<string>>(new Set())
  const [auditMap, setAuditMap] = useState<Record<string, PostEvent[]>>({})

  const [chat, setChat] = useState('')
  const [thinking, setThinking] = useState(false)
  const [thread, setThread] = useState<Msg[]>([
    {
      kind: 'agent',
      id: 'hello',
      text: 'This week is empty. I can fill it from your own schedule and your own voice — six slots, four channels.',
    },
  ])
  const loaded = useRef(false)
  const [linkUrl, setLinkUrl] = useState<string | null>(null)

  // Brand fetch
  useEffect(() => {
    let cancelled = false
    const cached = readBrand()
    if (cached) {
      setBrand(cached)
      setBrandStale(true)
    }

    fetch('/api/brand', { cache: 'no-store' })
      .then(async (r) => {
        if (r.status === 401) {
          router.replace('/signin')
          return null
        }
        if (r.status === 403) {
          router.replace('/signup')
          return null
        }
        if (r.ok) return (await r.json()) as Brand
        const body = (await r.json().catch(() => null)) as { message?: string; retryAt?: number } | null
        const failure = new Error(body?.message ?? 'Greenroom could not read your account.') as Error & {
          retryAt?: number
        }
        if (body?.retryAt) failure.retryAt = body.retryAt
        throw failure
      })
      .then((fresh: Brand | null) => {
        if (cancelled) return
        if (fresh) {
          if (
            cached &&
            (cached.mode !== fresh.mode ||
              cached.orgId !== fresh.orgId ||
              cached.accountType !== fresh.accountType)
          ) {
            try {
              for (const k of [
                'gr-brief',
                'gr-voice',
                'gr-schedule',
                'gr-pillars',
                'gr-share-id',
                'gr-promoted',
                'gr-share-links',
              ]) {
                localStorage.removeItem(k)
              }
              for (const k of Object.keys(localStorage)) {
                if (k.startsWith('gr-week-')) localStorage.removeItem(k)
              }
            } catch {
              /* ignore */
            }
          }
          saveBrand(fresh)
          setBrand(fresh)
          setBrandStale(false)
          try {
            localStorage.setItem('gr-account', `${fresh.accountType}:${fresh.orgName}`)
          } catch {
            /* ignore */
          }
          return
        }
        if (cached) {
          setBrand(cached)
          setBrandStale(true)
        } else {
          setBrandFailed({ message: 'Greenroom could not read your account.' })
        }
      })
      .catch((e: unknown) => {
        if (cancelled) return
        if (cached) {
          setBrand(cached)
          setBrandStale(true)
        } else {
          setBrandFailed({
            message: (e as Error)?.message ?? 'Greenroom could not read your account.',
            retryAt: (e as Error & { retryAt?: number })?.retryAt,
          })
        }
      })

    try {
      localStorage.setItem('gr-onboarded', '1')
    } catch {
      /* ignore */
    }
  }, [router])

  // Real per-post audit log fetch
  const refreshAudit = useCallback(async () => {
    try {
      const r = await fetch('/api/audit', { cache: 'no-store' })
      if (!r.ok) return
      const body = (await r.json()) as { ok?: boolean; events?: Record<string, PostEvent[]> } | null
      if (body?.events && typeof body.events === 'object') {
        setAuditMap(body.events)
      }
    } catch {
      /* audit log degrades silently */
    }
  }, [])

  useEffect(() => {
    if (!brand) return
    void refreshAudit()
  }, [brand, refreshAudit])

  const ownerActor = useMemo(() => {
    const typed = typeof window !== 'undefined' ? readOwnerName() : ''
    if (typed) return typed
    if (brand?.ownerName && !/^my organi[sz]ation$/i.test(brand.ownerName)) return brand.ownerName
    return brand?.orgName || 'Owner'
  }, [brand])

  const recordAudit = useCallback(
    (postId: string, kind: PostEventKind, actorRole: PostEventRole, detail?: string) => {
      const actor = actorRole === 'ai' ? 'Greenroom' : actorRole === 'system' ? 'Greenroom' : ownerActor
      const nowIso = new Date().toISOString()
      const tempId = `local-${postId}-${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      const optimistic: PostEvent = {
        id: tempId,
        postId,
        kind,
        actor,
        actorRole,
        ...(detail ? { detail } : {}),
        at: nowIso,
      }
      setAuditMap((prev) => ({
        ...prev,
        [postId]: [optimistic, ...(prev[postId] ?? [])].slice(0, 25),
      }))
      fetch('/api/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postId, kind, actor, actorRole, detail, at: nowIso }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((body: { event?: PostEvent } | null) => {
          if (!body?.event) return
          const saved = body.event
          setAuditMap((prev) => ({
            ...prev,
            [postId]: (prev[postId] ?? []).map((ev) => (ev.id === tempId ? saved : ev)),
          }))
        })
        .catch(() => {
          /* optimistic event stays visible */
        })
    },
    [ownerActor],
  )

  const weekScope = (brand?.orgName ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'unscoped'
  const hydratedRef = useRef(false)
  const loadedKey = useRef<string | null>(null)
  const serverReadOk = useRef(false)
  const latestWeek = useRef({
    drafts: [] as Draft[],
    sent: [] as string[],
    items: {} as Record<string, string>,
    bufferPosts: {} as Record<string, string>,
  })
  const promotingRef = useRef(false)
  const promotedRef = useRef<Set<string>>(new Set())

  useEffect(() => {
    try {
      const raw = localStorage.getItem('gr-promoted')
      if (raw) promotedRef.current = new Set(JSON.parse(raw) as string[])
    } catch {
      /* ignore */
    }
  }, [])

  useEffect(() => {
    if (!brand) return
    let cancelled = false
    hydratedRef.current = false
    serverReadOk.current = false
    setWeekReady(false)
    const k = (name: string) => `${name}-${weekScope}-${offset}`

    const local = (() => {
      try {
        const saved = localStorage.getItem(k('gr-week-drafts'))
        const parsed = saved ? (JSON.parse(saved) as Draft[]) : []
        const savedSent = localStorage.getItem(k('gr-week-sent'))
        const ids = savedSent ? (JSON.parse(savedSent) as string[]) : []
        const savedItems = localStorage.getItem(k('gr-week-items'))
        const map = savedItems ? (JSON.parse(savedItems) as Record<string, string>) : {}
        return {
          drafts: Array.isArray(parsed) ? parsed : [],
          sent: Array.isArray(ids) ? ids : [],
          items: map && typeof map === 'object' ? map : {},
          savedAt: localStorage.getItem(k('gr-week-saved')) ?? '',
        }
      } catch {
        return { drafts: [] as Draft[], sent: [] as string[], items: {} as Record<string, string>, savedAt: '' }
      }
    })()

    setDrafts(local.drafts)
    setSent(new Set(local.sent))
    setItems(local.items)
    if (local.drafts.length || local.sent.length) setWeekReady(true)

    fetch(`/api/week?offset=${offset}`, { cache: 'no-store' })
      .then((r) => {
        if (!r.ok) throw new Error('week read failed')
        return r.json()
      })
      .then(
        (
          body: {
            week: {
              drafts?: unknown[]
              sent?: string[]
              items?: Record<string, string>
              promoted?: string[]
              bufferPosts?: Record<string, string>
              savedAt?: string
            } | null
          } | null,
        ) => {
          if (cancelled) return
          serverReadOk.current = true
          const remote = body?.week
          if (remote?.savedAt && remote.savedAt > (local.savedAt || '')) {
            setDrafts(Array.isArray(remote.drafts) ? (remote.drafts as Draft[]) : [])
            setSent(new Set(Array.isArray(remote.sent) ? remote.sent : []))
            setItems(remote.items && typeof remote.items === 'object' ? remote.items : {})
            if (Array.isArray(remote.promoted)) {
              promotedRef.current = new Set(remote.promoted)
            }
            setBufferPosts(remote.bufferPosts && typeof remote.bufferPosts === 'object' ? remote.bufferPosts : {})
            try {
              localStorage.setItem(k('gr-week-saved'), remote.savedAt)
            } catch {
              /* ignore */
            }
            return
          }
          if (local.drafts.length) pushWeek(local)
        },
      )
      .catch(() => {
        /* offline or no store: local copy runs the week */
      })
      .finally(() => {
        hydratedRef.current = true
        loadedKey.current = `${weekScope}-${offset}`
        if (!cancelled) setWeekReady(true)
      })

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offset, brand, weekScope])

  function pushWeek(week: {
    drafts: Draft[]
    sent: string[]
    items: Record<string, string>
    bufferPosts?: Record<string, string>
  }) {
    fetch('/api/week', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        offset,
        drafts: week.drafts,
        sent: week.sent,
        items: week.items,
        promoted: [...promotedRef.current],
        bufferPosts: week.bufferPosts ?? {},
      }),
    }).catch(() => {
      /* local copy is still correct */
    })
  }

  useEffect(() => {
    if (!brand) return
    latestWeek.current = { drafts, sent: [...sent], items, bufferPosts }
    try {
      const k = (name: string) => `${name}-${weekScope}-${offset}`
      if (drafts.length) {
        localStorage.setItem(k('gr-week-drafts'), JSON.stringify(drafts))
        localStorage.setItem(k('gr-week-sent'), JSON.stringify([...sent]))
        localStorage.setItem(k('gr-week-items'), JSON.stringify(items))
        localStorage.setItem(k('gr-week-saved'), new Date().toISOString())
      } else {
        localStorage.removeItem(k('gr-week-drafts'))
        localStorage.removeItem(k('gr-week-sent'))
        localStorage.removeItem(k('gr-week-items'))
        localStorage.removeItem(k('gr-week-saved'))
      }
    } catch {
      /* ignore */
    }

    if (!hydratedRef.current) return
    if (loadedKey.current !== `${weekScope}-${offset}`) return
    if (!serverReadOk.current) return
    const timer = window.setTimeout(() => {
      pushWeek({
        drafts: latestWeek.current.drafts,
        sent: latestWeek.current.sent,
        items: latestWeek.current.items,
        bufferPosts: latestWeek.current.bufferPosts,
      })
    }, 1200)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drafts, sent, items, bufferPosts, offset, brand, weekScope])

  useEffect(() => {
    if (!brand) return
    if (!shareId && brand.shareId) setShareId(brand.shareId)
    if (brand.mode === 'real' && (brand.shareSlug || brand.shareId)) {
      const canonical = `${window.location.origin}/r/${brand.shareSlug || brand.shareId}`
      setShareLink(canonical)
      setLinkUrl(canonical)
    }
  }, [brand, shareId])

  useEffect(() => {
    if (!brand) return
    let id = shareId
    if (!id) {
      try {
        id = localStorage.getItem('gr-share-id')
      } catch {
        id = null
      }
    }
    if (!id) return
    if (!shareId) {
      setShareId(id)
      return
    }

    let cancelled = false

    let lastTs = 0

    const pullNotes = async () => {
      if (document.hidden) return
      try {
        const res = await fetch(`/api/review/${id}`, { cache: 'no-store' })
        if (!res.ok) return
        const body = await res.json()
        if (cancelled) return
        if (typeof body?.ts === 'number') lastTs = body.ts
        if (body?.threads) setClientNotes(body.threads)
        if (Array.isArray(body?.approved)) setApproved(new Set(body.approved))
      } catch {
        /* ignore */
      }
    }

    const pullApprovals = async () => {
      if (document.hidden) return
      try {
        const res = await fetch(`/api/review/${id}?light=1`, { cache: 'no-store' })
        if (!res.ok) return
        const body = await res.json()
        if (cancelled) return
        if (Array.isArray(body?.approved)) setApproved(new Set(body.approved))
        if (typeof body?.ts === 'number' && body.ts !== lastTs) {
          lastTs = body.ts
          await pullNotes()
        }
      } catch {
        /* ignore */
      }
    }

    const onVisibility = () => {
      if (!document.hidden) void pullApprovals()
    }

    void pullNotes()
    const fast = window.setInterval(pullApprovals, 15_000)
    const slow = window.setInterval(pullNotes, 45_000)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      cancelled = true
      window.clearInterval(fast)
      window.clearInterval(slow)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [brand, shareId])

  useEffect(() => {
    if (promotingRef.current || approved.size === 0) return
    const rows = [...approved]
      .filter((id) => !promotedRef.current.has(id) && items[id])
      .map((id) => {
        const d = drafts.find((x) => x.id === id)
        return d
          ? {
              draftId: id,
              contentItemId: items[id]!,
              channelId: d.channelId,
              text: d.text,
              dueAt: d.dueAt,
              ...(d.imageUrl ? { imageUrl: d.imageUrl } : {}),
              ...(d.thread ? { thread: d.thread } : {}),
              service: d.service,
            }
          : null
      })
      .filter((r): r is NonNullable<typeof r> => r !== null)
    if (rows.length === 0) return

    promotingRef.current = true
    ;(async () => {
      try {
        const res = await fetch('/api/schedule', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'promote', items: rows }),
        })
        if (!res.ok) return

        const done = (await res.json().catch(() => null)) as
          | { results?: Array<{ draftId?: string; postId?: string }> }
          | null
        const made = (done?.results ?? []).filter((r) => r.draftId && r.postId)
        if (made.length > 0) {
          setBufferPosts((map) => {
            const next = { ...map }
            for (const r of made) next[r.draftId!] = r.postId!
            return next
          })
        }

        for (const r of rows) {
          promotedRef.current.add(r.draftId)
        }
        void refreshAudit()
        try {
          localStorage.setItem('gr-promoted', JSON.stringify([...promotedRef.current]))
        } catch {
          /* ignore */
        }
        setThread((t) => [
          ...t,
          {
            kind: 'agent' as const,
            id: `promote-${Date.now()}`,
            at: Date.now(),
            text:
              brand?.mode === 'real'
                ? `Your client approved ${rows.length === 1 ? 'a post' : `${rows.length} posts`} — scheduled in Buffer.`
                : `Your client approved ${rows.length === 1 ? 'a post' : `${rows.length} posts`}.`,
          },
        ])
      } catch {
        /* retried on next poll */
      } finally {
        promotingRef.current = false
      }
    })()
  }, [approved, items, drafts, brand, refreshAudit])

  // Week days + channel timezone calendar arithmetic
  const primaryTz = brand?.channels[0]?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC'

  const weekDays = useMemo<WeekDayInfo[]>(() => {
    const mon = mondayIn(primaryTz, offset)
    const todayP = partsIn(primaryTz, new Date())
    const todayKey = `${todayP.year}-${String(todayP.monthIndex + 1).padStart(2, '0')}-${String(todayP.day).padStart(2, '0')}`
    return Array.from({ length: 7 }, (_, i) => {
      const cal = addDays(mon, i)
      const dateKey = `${cal.year}-${String(cal.monthIndex + 1).padStart(2, '0')}-${String(cal.day).padStart(2, '0')}`
      const utcNoon = new Date(Date.UTC(cal.year, cal.monthIndex, cal.day, 12, 0, 0))
      const monthName = utcNoon.toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' })
      const weekdayLong = utcNoon.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' })
      return {
        index: i,
        dayName: DAYS[i],
        dayNum: cal.day,
        isToday: dateKey === todayKey,
        isPast: dateKey < todayKey,
        dateKey,
        monthName,
        weekdayLong,
      }
    })
  }, [primaryTz, offset])

  const nowInfo = useMemo<NowInfo | null>(() => {
    const todayDay = weekDays.find((d) => d.isToday)
    if (!todayDay) return null
    const now = new Date()
    try {
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: primaryTz,
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
      }).formatToParts(now)
      const h = Number(parts.find((p) => p.type === 'hour')?.value ?? now.getHours()) % 24
      const m = Number(parts.find((p) => p.type === 'minute')?.value ?? now.getMinutes())
      return {
        dayIndex: todayDay.index,
        minuteOfDay: h * 60 + m,
        timeLabel: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`,
        nowMs: now.getTime(),
      }
    } catch {
      return {
        dayIndex: todayDay.index,
        minuteOfDay: now.getHours() * 60 + now.getMinutes(),
        timeLabel: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
        nowMs: now.getTime(),
      }
    }
  }, [weekDays, primaryTz])

  const weekLabel = useMemo(() => {
    const first = weekDays[0]
    const last = weekDays[6]
    if (!first || !last) return ''
    return `${first.monthName} ${first.dayNum} – ${last.monthName} ${last.dayNum}`
  }, [weekDays])

  const activeDay = weekDays[selectedDay] ?? weekDays[0]

  // Open schedule slots for the week on screen
  const slotsAt = useCallback(
    (off: number): OpenSlot[][] => {
      const out: OpenSlot[][] = [[], [], [], [], [], [], []]
      if (!brand) return out
      const chans = applySchedule(brand.channels, readSchedule())
      const now = Date.now()
      const todayIdx = partsIn(primaryTz, new Date()).weekday

      for (const c of chans) {
        for (const rule of (c.postingSchedule ?? []) as DayRule[]) {
          if (rule.paused) continue
          const idx = DAY_KEYS.indexOf(rule.day as (typeof DAY_KEYS)[number])
          if (idx < 0) continue
          for (const t of rule.times) {
            const [h, m] = t.split(':').map(Number)
            const at = zonedSlot(c.timezone ?? 'UTC', off * 7 + idx - todayIdx, h ?? 9, m ?? 0)
            if (at.getTime() <= now) continue
            out[idx].push({ channelId: c.id, service: c.service, time: t })
          }
        }
      }
      for (const d of out) d.sort((a, b) => a.time.localeCompare(b.time))
      return out
    },
    [brand, primaryTz],
  )

  const emptySlots = useMemo(() => slotsAt(offset), [slotsAt, offset])

  // Auto-jump forward once if current week has no drafts and all slots passed
  const autoJumped = useRef(false)
  useEffect(() => {
    if (!brand || autoJumped.current) return
    autoJumped.current = true
    const asked = Number(new URLSearchParams(window.location.search).get('w') ?? '0')
    if (Number.isFinite(asked) && asked > 0) return
    try {
      const saved = localStorage.getItem(`gr-week-drafts-${weekScope}-0`)
      if (saved && (JSON.parse(saved) as Draft[]).length) return
    } catch {
      /* ignore */
    }
    if (slotsAt(0).some((d) => d.length > 0)) return
    for (let off = 1; off <= 8; off++) {
      if (slotsAt(off).some((d) => d.length > 0)) {
        setOffset(off)
        return
      }
    }
  }, [brand, slotsAt, setOffset, weekScope])

  // Handle ?compose=1 deep-link once brand channels are available
  useEffect(() => {
    if (!pendingCompose || !brand) return
    const first = brand.channels[0]
    setEditingDraft(null)
    setComposing(nextSlot(first?.postingSchedule as DayRule[] | undefined, first?.timezone ?? 'UTC'))
    setPendingCompose(false)
  }, [pendingCompose, brand])

  // Handle pendingPost deep-link (bell or ?post=...)
  useEffect(() => {
    if (!pendingPost) return
    const target = drafts.find((d) => d.id === pendingPost)
    if (!target) {
      if (weekReady && brand) {
        const prefix = `gr-week-drafts-${weekScope}-`
        try {
          for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i)
            if (!key || !key.startsWith(prefix)) continue
            const w = Number(key.slice(prefix.length))
            if (!Number.isFinite(w) || w === offset) continue
            const parsed = JSON.parse(localStorage.getItem(key) ?? '[]') as Draft[]
            if (Array.isArray(parsed) && parsed.some((d) => d?.id === pendingPost)) {
              setOffset(w)
              return
            }
          }
        } catch {
          /* ignore */
        }
      }
      return
    }
    const tz = brand?.channels.find((c) => c.id === target.channelId)?.timezone ?? primaryTz
    const dk = dateKeyInTz(target.dueAt, tz)
    const dIdx = weekDays.find((w) => w.dateKey === dk)?.index
    if (dIdx !== undefined) setSelectedDay(dIdx)
    setAnimatePostSwap(true)
    setSelectedId(target.id)
    setStageMode('post')
    setStageOpen(true)
    setNoteFocus(true)
    setPendingPost(null)
    try {
      const u = new URL(window.location.href)
      u.searchParams.set('post', target.id)
      window.history.replaceState(null, '', u.toString())
    } catch {
      /* ignore */
    }
  }, [pendingPost, drafts, brand, primaryTz, weekDays, weekReady, weekScope, offset, setOffset])

  // Keep selectedId valid when drafts load or change
  useEffect(() => {
    if (drafts.length === 0) {
      setSelectedId(null)
      return
    }
    if (selectedId && drafts.some((d) => d.id === selectedId)) return
    const sorted = [...drafts].sort((a, b) => a.dueAt.localeCompare(b.dueAt))
    const now = Date.now()
    const nextUp = sorted.find((d) => Date.parse(d.dueAt) >= now) ?? sorted[0]
    if (nextUp) setSelectedId(nextUp.id)
  }, [drafts, selectedId])

  const selectedDraft = useMemo(
    () => (selectedId ? drafts.find((d) => d.id === selectedId) ?? null : null),
    [drafts, selectedId],
  )

  // Tours
  const [tourOpen, setTourOpen] = useState(false)
  const [postTourOpen, setPostTourOpen] = useState(false)
  const userOpenedPostRef = useRef(false)

  const weekTourSteps = useMemo(
    () =>
      weekTour(brand?.accountType ?? 'personal').map((s) => {
        if (s.id === 'plan' || s.id === 'stage-mode') {
          return {
            ...s,
            onEnter: () => {
              setStageMode('assistant')
              setStageOpen(true)
            },
          }
        }
        if (s.id === 'preflight') {
          return {
            ...s,
            onEnter: () => {
              setStageMode('post')
              setStageOpen(true)
              if (!selectedId && drafts[0]) setSelectedId(drafts[0].id)
            },
          }
        }
        return s
      }),
    [brand, selectedId, drafts],
  )

  useEffect(() => {
    if (!weekReady || !brand || tourOpen) return
    try {
      if (localStorage.getItem(weekTourKey(brand.accountType)) === '1') return
    } catch {
      /* ignore */
    }
    setTourOpen(true)
  }, [weekReady, brand, tourOpen])

  function closeTour() {
    setTourOpen(false)
    try {
      if (brand) localStorage.setItem(weekTourKey(brand.accountType), '1')
    } catch {
      /* ignore */
    }
  }

  useEffect(() => {
    if (!selectedDraft || !brand || tourOpen || !userOpenedPostRef.current) return
    try {
      if (localStorage.getItem(POST_TOUR_KEY) === '1') return
    } catch {
      /* ignore */
    }
    setPostTourOpen(true)
  }, [selectedDraft, brand, tourOpen])

  function closePostTour() {
    setPostTourOpen(false)
    try {
      localStorage.setItem(POST_TOUR_KEY, '1')
    } catch {
      /* ignore */
    }
  }

  const removedInBuffer = useMemo(() => {
    const out = new Set<string>()
    const posts = brand?.posts ?? []
    if (posts.length === 0) return out
    const ids = new Set(posts.map((p) => p.id))
    let oldest = Infinity
    for (const p of posts) {
      const at = Date.parse(p.dueAt ?? '')
      if (Number.isFinite(at) && at < oldest) oldest = at
    }
    for (const [draftId, postId] of Object.entries(bufferPosts)) {
      if (!postId || ids.has(postId)) continue
      const d = drafts.find((x) => x.id === draftId)
      if (!d) continue
      const at = Date.parse(d.dueAt)
      if (Number.isFinite(oldest) && at < oldest) continue
      out.add(draftId)
    }
    return out
  }, [brand, bufferPosts, drafts])

  const flash = useCallback((message: string, ms = 3200, kind: 'info' | 'success' | 'error' = 'info') => {
    if (kind === 'success') toast.success(message, { duration: ms })
    else if (kind === 'error') toast.error(message, { duration: ms })
    else toast.info(message, { duration: ms })
  }, [])

  const updateMsg = useCallback((id: string, patch: Partial<{ steps: Step[]; text: string }>) => {
    setThread((t) => t.map((m) => (m.id === id ? ({ ...m, ...patch } as Msg) : m)))
  }, [])

  const plan = useCallback(
    async (mixOverride?: Array<{ pillar: string; pct: number }>) => {
      if (!brand) return
      setPlanning(true)
      setStageMode('assistant')
      setStageOpen(true)
      const planId = `plan-${Date.now()}`
      setThread((t) => [
        ...t,
        {
          kind: 'agent' as const,
          id: planId,
          at: Date.now(),
          text: '',
          steps: [
            { label: 'Reading your schedule and voice', state: 'done' as const },
            { label: 'Choosing which slot takes which pillar', state: 'running' as const },
            { label: 'Writing the posts', state: 'pending' as const },
            { label: 'Checking each one against its channel limit', state: 'pending' as const },
          ],
        },
      ])
      try {
        const res = await fetch('/api/plan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            weekOffset: offset,
            mix: mixOverride ?? mixOf(brand).map((m) => ({ pillar: m.pillar, pct: m.pct })),
            recent: brand.posts.slice(0, 10).map((p) => p.text),
            brief: readBrief(),
            schedule: readSchedule(),
          }),
        })
        if (res.status === 401) return refreshThen('/week')
        const body = await res.json()
        if (!res.ok) throw new Error(body?.message ?? 'Could not plan this week.')
        const got: Draft[] = body.drafts ?? []

        // Fix B4: replace drafts AND prune stale sent / items / approved / bufferPosts entries
        // so header counts can never drift negative after a re-plan.
        const keepIds = new Set(got.map((d) => d.id))
        setDrafts(got)
        setSent((prev) => new Set([...prev].filter((id) => keepIds.has(id))))
        setApproved((prev) => new Set([...prev].filter((id) => keepIds.has(id))))
        setItems((prev) => {
          const next: Record<string, string> = {}
          for (const [k, v] of Object.entries(prev)) {
            if (keepIds.has(k)) next[k] = v
          }
          return next
        })
        setBufferPosts((prev) => {
          const next: Record<string, string> = {}
          for (const [k, v] of Object.entries(prev)) {
            if (keepIds.has(k)) next[k] = v
          }
          return next
        })
        setSelectedId(got[0]?.id ?? null)

        for (const d of got) {
          recordAudit(d.id, 'drafted', 'ai', 'Drafted for the week')
        }

        updateMsg(planId, {
          steps: [
            { label: 'Read your schedule and voice', state: 'done' },
            { label: 'Chose which slot takes which pillar', state: 'done' },
            { label: `Wrote ${got.length} ${got.length === 1 ? 'post' : 'posts'}`, state: 'done' },
            { label: 'Checked each one against its channel limit', state: 'done' },
          ],
        })
        setThread((t) => [
          ...t,
          {
            kind: 'agent',
            id: `done-${Date.now()}`,
            at: Date.now(),
            text: got.length
              ? brand?.accountType === 'client'
                ? `Planned ${got.length} posts. Select one to inspect it, add a visual, or send it to review.`
                : `Planned ${got.length} posts. Select one to inspect it, add a visual, or schedule it.`
              : 'No open slots — every channel is paused or already scheduled this week.',
          },
          ...(got.length
            ? [
                {
                  kind: 'decision' as const,
                  id: `mix-${Date.now()}`,
                  text: 'Your mix came in the same as last week. Keep it, or lean harder on teaching?',
                  options: [
                    { label: 'Keep it', action: 'keep' },
                    { label: 'More educational', action: 'educational' },
                    { label: 'Less product', action: 'lessproduct' },
                  ],
                },
              ]
            : []),
        ])
      } catch (e) {
        updateMsg(planId, {
          steps: [
            { label: 'Read your schedule and voice', state: 'done' },
            { label: 'Planning stopped', state: 'failed' },
          ],
        })
        setThread((t) => [
          ...t,
          { kind: 'agent', id: `err-${Date.now()}`, at: Date.now(), text: (e as Error).message },
        ])
      } finally {
        setPlanning(false)
      }
    },
    [brand, offset, updateMsg, recordAudit],
  )

  // Thread per week
  useEffect(() => {
    let cancelled = false
    loaded.current = false

    const greeting = (link?: string) => {
      const base =
        offset === 0
          ? 'This week is empty. I can fill it from your own schedule and your own voice — six slots, four channels.'
          : 'Nothing planned for this week yet. Say the word and I will fill it from your schedule.'
      return link
        ? `${base}\n\nYour client’s review link is ${link} — one permanent link for this account. It never expires, and it updates automatically as you send.`
        : base
    }

    let remembered: string | null = null
    if (brand?.mode === 'real' && (brand.shareSlug || brand.shareId)) {
      remembered = `${window.location.origin}/r/${brand.shareSlug || brand.shareId}`
    } else {
      try {
        const map = JSON.parse(localStorage.getItem('gr-share-links') || '{}') as Record<string, string>
        remembered = map[String(offset)] ?? null
      } catch {
        /* ignore */
      }
    }
    setLinkUrl(remembered)
    setShareLink(remembered)
    setThread([{ kind: 'agent', id: `hello-${offset}`, at: Date.now(), text: greeting(remembered ?? undefined) }])

    ;(async () => {
      try {
        const res = await fetch(`/api/thread?offset=${offset}`, { cache: 'no-store' })
        const body = await res.json()
        if (!cancelled && Array.isArray(body?.messages) && body.messages.length > 0) {
          setThread(body.messages as Msg[])
        }
      } catch {
        /* ignore */
      } finally {
        if (!cancelled) loaded.current = true
      }
    })()

    return () => {
      cancelled = true
    }
  }, [offset])

  useEffect(() => {
    if (!loaded.current || thread.length === 0) return
    const timer = window.setTimeout(() => {
      fetch('/api/thread', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ offset, messages: thread }),
      }).catch(() => {
        /* ignore */
      })
    }, 1200)
    return () => window.clearTimeout(timer)
  }, [thread, offset])

  function decide(action: string, msgId: string) {
    setThread((t) => t.filter((m) => m.id !== msgId))
    if (!brand) return
    const base = mixOf(brand)
    if (action === 'keep') {
      setThread((t) => [...t, { kind: 'note', id: `n-${Date.now()}`, text: 'Kept last week’s mix.' }])
      return
    }
    const adjusted = base.map((m) => {
      if (action === 'educational' && m.pillar === 'Educational') return { ...m, pct: m.pct + 10 }
      if (action === 'educational' && m.pillar === 'Product') return { ...m, pct: Math.max(0, m.pct - 10) }
      if (action === 'lessproduct' && m.pillar === 'Product') return { ...m, pct: Math.max(0, m.pct - 15) }
      return m
    })
    setThread((t) => [...t, { kind: 'note', id: `n-${Date.now()}`, text: 'Re-planning with the mix you chose.' }])
    plan(adjusted.map((m) => ({ pillar: m.pillar, pct: m.pct })))
  }

  async function sendToReview(d: Draft) {
    if (!brand) return
    const label = `“${d.text.slice(0, 38)}…”`
    const say = (text: string) =>
      setThread((t) => [...t, { kind: 'agent' as const, id: `m-${Date.now()}-${Math.random()}`, at: Date.now(), text }])

    const alreadySent = sent.has(d.id)
    if (alreadySent) {
      flash('Already sent — your client can see this one.')
      return
    }
    setSent((s) => new Set(s).add(d.id))
    say(`Sending ${label} to Buffer.`)
    flash('Sending to Buffer…', 9000)

    try {
      const draftRes = await fetch('/api/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'draft',
          drafts: [{ id: d.id, channelId: d.channelId, text: d.text, dueAt: d.dueAt, pillar: d.pillar, imageUrl: d.imageUrl }],
        }),
      })
      if (draftRes.status === 401) return refreshThen('/week')
      const draftBody = await draftRes.json()
      const item = draftBody.results?.[0]
      if (!item || item.message) {
        const reason = item?.message ?? 'Buffer rejected the draft.'
        const wait = item?.retryAt
          ? ` Try again in about ${Math.max(1, Math.round((item.retryAt - Date.now()) / 60000))} minutes.`
          : ''
        throw new Error(reason + wait)
      }

      if (brand.accountType === 'client') {
        setItems((m) => ({ ...m, [d.id]: item.contentItemId }))
        setSent((s) => new Set(s).add(d.id))
        void refreshAudit()
        say(`${label} is in Buffer as a draft. Nothing can publish until your client approves it.`)
        flash('Sent. Your client can see it on the shared link.', 4000, 'success')
        return
      }

      const promoteRes = await fetch('/api/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'promote',
          items: [
            {
              draftId: d.id,
              contentItemId: item.contentItemId,
              channelId: d.channelId,
              text: d.text,
              dueAt: d.dueAt,
              imageUrl: d.imageUrl,
              thread: d.thread,
              service: d.service,
            },
          ],
        }),
      })
      const promoteBody = await promoteRes.json()
      const done = promoteBody.results?.[0]
      if (!done?.scheduled) throw new Error(done?.message ?? 'Buffer did not schedule it.')

      if (done.postId) {
        setBufferPosts((map) => ({ ...map, [d.id]: done.postId }))
      }
      setSent((s) => new Set(s).add(d.id))
      void refreshAudit()
      flash('Scheduled in Buffer.', 4000, 'success')
      say(
        done.via === 'simulated'
          ? `${label} is scheduled — sample brand, so no real post was created.`
          : `${label} is scheduled in Buffer for ${new Date(d.dueAt).toLocaleString('en-GB', {
              weekday: 'short',
              hour: '2-digit',
              minute: '2-digit',
            })}.`,
      )
    } catch (e) {
      if (!alreadySent) {
        setSent((s) => {
          const next = new Set(s)
          next.delete(d.id)
          return next
        })
      }
      say(`That did not go through: ${(e as Error).message}`)
      flash('That did not go through — open the Assistant tab for details.', 5000, 'error')
    }
  }

  const [schedulingWeek, setSchedulingWeek] = useState(false)
  async function scheduleWeek() {
    if (!brand || schedulingWeek) return
    const todo = drafts.filter((d) => !sent.has(d.id))
    if (todo.length === 0) return

    const say = (text: string) =>
      setThread((t) => [...t, { kind: 'agent' as const, id: `sw-${Date.now()}-${Math.random()}`, at: Date.now(), text }])

    setSchedulingWeek(true)
    say(`Scheduling ${todo.length} ${todo.length === 1 ? 'post' : 'posts'} — this goes straight to your Buffer schedule.`)

    let done = 0
    const failed: string[] = []

    for (const d of todo) {
      try {
        const draftRes = await fetch('/api/schedule', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'draft',
            drafts: [{ id: d.id, channelId: d.channelId, text: d.text, dueAt: d.dueAt, pillar: d.pillar, imageUrl: d.imageUrl }],
          }),
        })
        if (draftRes.status === 401) {
          setSchedulingWeek(false)
          return refreshThen('/week')
        }
        const draftBody = await draftRes.json()
        const item = draftBody.results?.[0]
        if (!item?.contentItemId) {
          failed.push(d.text.slice(0, 24))
          if (item?.retryAt || /rate limit/i.test(item?.message ?? '')) {
            setSchedulingWeek(false)
            flash(item?.message ?? 'Buffer is rate limiting this app.', 6000, 'error')
            return
          }
          continue
        }

        const promoteRes = await fetch('/api/schedule', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'promote',
            items: [
              {
                draftId: d.id,
                contentItemId: item.contentItemId,
                channelId: d.channelId,
                text: d.text,
                dueAt: d.dueAt,
                imageUrl: d.imageUrl,
                thread: d.thread,
                service: d.service,
              },
            ],
          }),
        })
        const promoteBody = await promoteRes.json()
        const resItem = promoteBody.results?.[0]
        if (!resItem?.scheduled) {
          failed.push(d.text.slice(0, 24))
          continue
        }

        done += 1
        setSent((s) => new Set(s).add(d.id))
        setItems((m) => ({ ...m, [d.id]: item.contentItemId }))
        if (resItem.postId) {
          setBufferPosts((map) => ({ ...map, [d.id]: resItem.postId }))
        }
      } catch {
        failed.push(d.text.slice(0, 24))
      }
    }

    setSchedulingWeek(false)
    if (done > 0) {
      void refreshAudit()
      flash(`${done} ${done === 1 ? 'post' : 'posts'} scheduled in Buffer.`, 4000, 'success')
    }
    say(
      failed.length === 0
        ? `${done} scheduled. They are in your Buffer schedule — nothing else to do.`
        : `${done} scheduled, ${failed.length} did not go through. Select one to try again.`,
    )
  }

  // Keep shared review link synced as posts are sent
  useEffect(() => {
    if (!brand || brand.accountType !== 'client' || !shareId) return
    const posts = drafts
      .filter((d) => items[d.id])
      .map((d) => ({ ...d, contentItemId: items[d.id] }))
    if (posts.length === 0) return

    const timer = window.setTimeout(() => {
      fetch('/api/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ weekOffset: offset, posts, ownerName: readOwnerName() || brand.ownerName }),
      }).catch(() => {
        /* ignore */
      })
    }, 1500)
    return () => window.clearTimeout(timer)
  }, [shareId, drafts, items, offset, brand])

  async function deleteDraft(d: Draft) {
    const contentItemId = items[d.id]
    setDrafts((list) => list.filter((x) => x.id !== d.id))
    setSent((s) => {
      const next = new Set(s)
      next.delete(d.id)
      return next
    })
    setItems((m) => {
      const next = { ...m }
      delete next[d.id]
      return next
    })
    setApproved((s) => {
      const next = new Set(s)
      next.delete(d.id)
      return next
    })
    setBufferPosts((m) => {
      const next = { ...m }
      delete next[d.id]
      return next
    })
    if (selectedId === d.id) setSelectedId(null)
    recordAudit(d.id, 'pulled', 'owner', 'Removed from week')
    flash('Removed from your week.')

    if (!brand || brand.mode !== 'real' || !contentItemId) return
    try {
      const res = await fetch('/api/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', items: [{ contentItemId }] }),
      })
      const body = (await res.json().catch(() => null)) as { deleted?: Array<{ ok: boolean }> } | null
      if (body?.deleted?.[0]?.ok) flash('Deleted here and in Buffer.', 4000, 'success')
      else flash('Removed here. Buffer kept its draft — delete it there if you need to.', 5000, 'error')
    } catch {
      flash('Removed here. Buffer may still hold the draft.', 5000, 'error')
    }
  }

  function requestDelete(d: Draft) {
    if (confirmDelete !== d.id) {
      setConfirmDelete(d.id)
      window.setTimeout(() => setConfirmDelete((c) => (c === d.id ? null : c)), 4000)
      return
    }
    setConfirmDelete(null)
    void deleteDraft(d)
  }

  async function share() {
    if (!brand) return
    const say = (text: string) =>
      setThread((t) => [...t, { kind: 'agent' as const, id: `s-${Date.now()}-${Math.random()}`, at: Date.now(), text }])

    const posts = drafts
      .filter((d) => items[d.id])
      .map((d) => ({ ...d, contentItemId: items[d.id] }))

    if (posts.length === 0) {
      const anyDrafts = drafts.length > 0
      flash(
        anyDrafts
          ? 'Send a post to review first — the link only carries posts you have sent.'
          : 'Nothing to share yet — plan or write a post first.',
      )
      setStageMode('assistant')
      setStageOpen(true)
      say(
        anyDrafts
          ? 'Nothing on the link yet. Send a post to review and it appears there; the rest of your week stays private.'
          : 'Plan or write something first — the link carries the calendar, and there is nothing on it yet.',
      )
      return
    }

    flash('Creating the link…', 8000)

    try {
      const res = await fetch('/api/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ weekOffset: offset, posts, ownerName: readOwnerName() || brand.ownerName }),
      })
      const body = await res.json()
      if (!res.ok) throw new Error(body?.error ?? 'Could not create the link.')
      const url = `${location.origin}${body.path}`
      setShareLink(url)
      setLinkUrl(url)
      try {
        const map = JSON.parse(localStorage.getItem('gr-share-links') || '{}') as Record<string, string>
        map[String(offset)] = url
        localStorage.setItem('gr-share-links', JSON.stringify(map))
      } catch {
        /* ignore */
      }
      if (body.token) {
        try {
          localStorage.setItem('gr-share-id', body.token)
        } catch {
          /* ignore */
        }
        setShareId(body.token)
      }
      try {
        await navigator.clipboard.writeText(url)
        flash('Link copied to your clipboard.', 3500, 'success')
        say(
          `Link copied. ${posts.length} ${posts.length === 1 ? 'post' : 'posts'} on it. Your client approves in the browser — no Buffer account, and they never see how the drafts were made.`,
        )
      } catch {
        flash('Link ready — copy it from the Assistant tab.')
        setStageMode('assistant')
        setStageOpen(true)
        say(`Link ready below. ${posts.length} on it.`)
      }
    } catch (e) {
      flash((e as Error).message, 4500, 'error')
      say((e as Error).message)
    }
  }

  async function ask(overrideText?: string) {
    const text = (overrideText ?? chat).trim()
    if (!text || !brand) return
    if (!overrideText) setChat('')
    setStageMode('assistant')
    setStageOpen(true)
    setThread((t) => [...t, { kind: 'user' as const, id: `u-${Date.now()}`, at: Date.now(), text }])
    setThinking(true)
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          focusId: selectedId,
          link: linkUrl ?? undefined,
          drafts: drafts.map((d) => ({
            id: d.id,
            service: d.service,
            text: d.text,
            dueAt: d.dueAt,
            pillar: d.pillar,
            hasImage: Boolean(d.imageUrl),
          })),
        }),
      })
      const body = await res.json()
      setThread((t) => [
        ...t,
        {
          kind: 'agent' as const,
          id: `a-${Date.now()}`,
          at: Date.now(),
          text: body.reply ?? 'I did not catch that.',
        },
      ])
      if (body.text && body.draftId) {
        setDrafts((ds) =>
          ds.map((d) => (d.id === body.draftId ? { ...d, text: body.text, chars: body.text.length } : d)),
        )
        recordAudit(body.draftId, 'edited', 'ai', 'Rewritten by assistant')
      }
    } catch {
      setThread((t) => [
        ...t,
        { kind: 'agent' as const, id: `e-${Date.now()}`, at: Date.now(), text: 'That did not go through. Try again.' },
      ])
    } finally {
      setThinking(false)
    }
  }

  // Real daily-limit calculation using channel-local YYYY-MM-DD via lib/tz.ts + schedule rules
  const { atLimit, dailyUsage } = useMemo(() => {
    if (!brand || !selectedDraft) {
      return { atLimit: {} as Record<string, boolean>, dailyUsage: { used: 0, limit: 2 } }
    }
    const chans = applySchedule(brand.channels, readSchedule())
    const ch = chans.find((c) => c.id === selectedDraft.channelId)
    const tz = ch?.timezone ?? 'UTC'
    const targetDateKey = dateKeyInTz(selectedDraft.dueAt, tz)

    const seenKeys = new Set<string>()
    let count = 0
    for (const d of drafts) {
      if (d.channelId !== selectedDraft.channelId) continue
      if (dateKeyInTz(d.dueAt, tz) !== targetDateKey) continue
      seenKeys.add(`${d.channelId}:${d.dueAt}:${d.text.trim().slice(0, 48)}`)
      count += 1
    }
    for (const p of brand.posts) {
      if (p.channelId !== selectedDraft.channelId || !p.dueAt) continue
      if (dateKeyInTz(p.dueAt, tz) !== targetDateKey) continue
      const key = `${p.channelId}:${p.dueAt}:${p.text.trim().slice(0, 48)}`
      if (seenKeys.has(key)) continue
      seenKeys.add(key)
      count += 1
    }

    const weekdayIdx = partsIn(tz, new Date(selectedDraft.dueAt)).weekday
    const dayKey = DAY_KEYS[weekdayIdx] ?? 'mon'
    const rule = (ch?.postingSchedule as DayRule[] | undefined)?.find((r) => r.day === dayKey)
    const configured = rule && !rule.paused ? rule.times.length : 0
    const limit = configured > 0 ? configured : 2

    return {
      dailyUsage: { used: count, limit },
      atLimit: { [selectedDraft.channelId]: count > limit },
    }
  }, [brand, selectedDraft, drafts])

  // Debounced edit audit tracking
  const editTimerRef = useRef<number | null>(null)
  const handleUpdateDraft = useCallback(
    (patch: Partial<Draft>) => {
      if (!selectedDraft) return
      const targetId = selectedDraft.id
      setDrafts((list) =>
        list.map((x) =>
          x.id === targetId ? { ...x, ...patch, chars: (patch.text ?? x.text).length } : x,
        ),
      )
      if (patch.imageUrl !== undefined) {
        recordAudit(targetId, 'edited', 'owner', patch.imageUrl ? 'Updated visual' : 'Removed visual')
      } else if (patch.text !== undefined) {
        if (editTimerRef.current) window.clearTimeout(editTimerRef.current)
        editTimerRef.current = window.setTimeout(() => {
          recordAudit(targetId, 'edited', 'owner', 'Edited copy')
        }, 1500)
      }
    },
    [selectedDraft, recordAudit],
  )

  const queued = useMemo(
    () =>
      drafts
        .filter((d) => d.id !== selectedDraft?.id)
        .map((d) => ({ channelId: d.channelId, text: d.text })),
    [drafts, selectedDraft],
  )

  // Honest counts derived directly from active drafts (never negative)
  const unscheduledCount = useMemo(
    () => drafts.filter((d) => !sent.has(d.id)).length,
    [drafts, sent],
  )
  const shareableCount = useMemo(
    () => drafts.filter((d) => Boolean(items[d.id])).length,
    [drafts, items],
  )

  const selectedPostState: 'in-review' | 'cleared' | undefined = selectedDraft
    ? approved.has(selectedDraft.id)
      ? 'cleared'
      : sent.has(selectedDraft.id)
        ? 'in-review'
        : undefined
    : undefined

  const selectedNotes = selectedDraft
    ? (clientNotes[selectedDraft.id]?.length ?? 0) > 0
      ? clientNotes[selectedDraft.id]!
      : noteFocus && pendingNote
        ? [{ id: 'notice', authorName: pendingNote.author, text: pendingNote.text, createdAt: pendingNote.at }]
        : []
    : []

  function handleSelectPost(d: Draft) {
    userOpenedPostRef.current = true
    setComposing(null)
    setEditingDraft(null)
    setAnimatePostSwap(!keyboardStepRef.current)
    setSelectedId(d.id)
    const tz = brand?.channels.find((c) => c.id === d.channelId)?.timezone ?? primaryTz
    const dk = dateKeyInTz(d.dueAt, tz)
    const dayIdx = weekDays.find((w) => w.dateKey === dk)?.index
    if (dayIdx !== undefined) setSelectedDay(dayIdx)
    setStageMode('post')
    setStageOpen(true)
  }

  function handleOpenSlot(dayIndex: number, slot: OpenSlot) {
    const ch = brand?.channels.find((c) => c.id === slot.channelId)
    const [h, m] = slot.time.split(':').map(Number)
    const todayIdx = partsIn(ch?.timezone ?? primaryTz, new Date()).weekday
    setEditingDraft(null)
    setComposing(zonedSlot(ch?.timezone ?? 'UTC', offset * 7 + dayIndex - todayIdx, h ?? 9, m ?? 0))
  }

  function handleViewKeyDown(e: React.KeyboardEvent<HTMLButtonElement>, current: 'day' | 'week') {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'Home' || e.key === 'End') {
      e.preventDefault()
      setViewMode(current === 'day' ? 'week' : 'day')
    }
  }

  function jumpToToday() {
    setOffset(0)
    const todayIdx = partsIn(primaryTz, new Date()).weekday
    setSelectedDay(todayIdx)
  }

  function closeInspectorPost() {
    setSelectedId(null)
    setStageOpen(false)
    setNoteFocus(false)
    setPendingNote(null)
    try {
      const u = new URL(window.location.href)
      u.searchParams.delete('post')
      window.history.replaceState(null, '', u.toString())
    } catch {
      /* ignore */
    }
  }

  const orgDisplayName = brand?.orgName || 'Your workspace'

  return (
    <main
      data-notes={Object.keys(clientNotes).length}
      className="gr-week-shell"
      style={{
        ['--gr-rail-col' as string]: `${railCollapsed ? 64 : 236}px`,
      }}
    >
      <Curtain />

      {/* 1. Rail */}
      <div data-tour="rail" className="gr-week-rail-slot">
        <Rail
          brand={brand}
          collapsed={railCollapsed}
          onToggle={toggleRail}
          onNewPost={() => {
            setEditingDraft(null)
            setComposing(defaultSlot())
          }}
          onToggleAssistant={() => {
            setStageMode('assistant')
            setStageOpen((o) => (stageMode === 'assistant' ? !o : true))
          }}
          aiActive={stageMode === 'assistant' && stageOpen}
          aiAlert={planning || thinking || thread.some((m) => m.kind === 'decision')}
        />
      </div>

      {brand && <Tour steps={weekTourSteps} open={tourOpen} onClose={closeTour} />}
      {brand && <Tour steps={postTour(brand.accountType)} open={postTourOpen} onClose={closePostTour} />}

      {/* 2. Week Desk */}
      <section className="gr-week-desk">
        {/* Top identity bar (static org identity, client bell, mobile stage trigger) */}
        <div className="gr-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
            <span
              aria-hidden="true"
              style={{
                width: 24,
                height: 24,
                borderRadius: 'var(--gr-r-in)',
                background: 'var(--gr-emerald)',
                color: '#f6f3ec',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.16), inset 0 0 0 1px var(--line)',
                display: 'grid',
                placeItems: 'center',
                fontSize: 'var(--gr-fs-s)',
                fontWeight: 600,
                letterSpacing: '0.01em',
                flex: '0 0 auto',
              }}
            >
              {monogram(orgDisplayName)}
            </span>
            <span
              style={{
                fontSize: 'var(--gr-fs-m)',
                fontWeight: 500,
                color: 'var(--ink)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {orgDisplayName}
            </span>
            {brandStale && (
              <span className="gr-chip" data-tone="wait" title="Showing cached account data while syncing with Buffer">
                Syncing
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 'auto', flex: '0 0 auto' }}>
            {brand?.accountType === 'client' && <NotificationBell />}
            <button
              type="button"
              className="btn-ghost gr-mobile-stage-btn"
              onClick={() => {
                setStageMode(selectedDraft ? 'post' : 'assistant')
                setStageOpen(true)
              }}
              style={{ height: 32, padding: '0 10px', fontSize: 'var(--gr-fs-s)' }}
            >
              {selectedDraft ? 'Inspector' : 'Assistant'}
            </button>
          </div>
        </div>

        {/* Page head: week title, pager, Day | Week toggle, Plan with AI, primary CTA */}
        <header className="gr-page-head">
          <div className="gr-head-left">
            <h1
              style={{
                fontSize: 'var(--gr-fs-l)',
                fontWeight: 500,
                lineHeight: '32px',
                letterSpacing: '-0.022em',
                color: 'var(--ink)',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {viewMode === 'day' && activeDay
                ? `${activeDay.weekdayLong}, ${activeDay.monthName} ${activeDay.dayNum}`
                : weekLabel || 'This week'}
            </h1>

            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setOffset((o) => Math.max(0, o - 1))}
                disabled={offset === 0}
                aria-label="Previous week"
                style={{
                  width: 32,
                  height: 32,
                  padding: 0,
                  borderRadius: 'var(--gr-r-ctl)',
                  opacity: offset === 0 ? 0.45 : 1,
                }}
              >
                ‹
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setOffset((o) => o + 1)}
                aria-label="Next week"
                style={{
                  width: 32,
                  height: 32,
                  padding: 0,
                  borderRadius: 'var(--gr-r-ctl)',
                }}
              >
                ›
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={jumpToToday}
                style={{
                  height: 32,
                  padding: '0 10px',
                  fontSize: 'var(--gr-fs-m)',
                  borderRadius: 'var(--gr-r-ctl)',
                  color: offset === 0 ? 'var(--ink)' : 'var(--ink-muted)',
                }}
              >
                Today
              </button>
            </div>
          </div>

          <div className="gr-head-right">
            <div role="tablist" aria-label="View mode" className="gr-seg">
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'day'}
                tabIndex={viewMode === 'day' ? 0 : -1}
                onClick={() => setViewMode('day')}
                onKeyDown={(e) => handleViewKeyDown(e, 'day')}
              >
                Day
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'week'}
                tabIndex={viewMode === 'week' ? 0 : -1}
                onClick={() => setViewMode('week')}
                onKeyDown={(e) => handleViewKeyDown(e, 'week')}
              >
                Week
              </button>
            </div>

            <button
              type="button"
              className="btn-ghost"
              data-tour="plan"
              onClick={() => {
                setStageMode('assistant')
                setStageOpen(true)
                if (drafts.length === 0 && !planning) void plan()
              }}
              disabled={planning}
              style={{ height: 36, padding: '0 12px' }}
            >
              {planning ? 'Planning…' : 'Plan with AI'}
            </button>

            <button
              type="button"
              className="btn-ghost"
              data-tour="write-header"
              onClick={() => {
                setEditingDraft(null)
                setComposing(defaultSlot())
              }}
              style={{ height: 36, padding: '0 12px' }}
            >
              + New
            </button>

            {brand?.accountType === 'client' ? (
              <button
                type="button"
                className="btn"
                data-tour="primary-action"
                onClick={share}
                title={
                  shareableCount === 0
                    ? 'Send a post to review first — the link carries posts already sent.'
                    : 'One permanent link for this account. It never expires, and updates automatically as you send.'
                }
                style={{ height: 36, padding: '0 14px' }}
              >
                <span>Share with client</span>
                {shareableCount > 0 && <span className="gr-count-badge">{shareableCount}</span>}
              </button>
            ) : (
              <button
                type="button"
                className="btn"
                data-tour="primary-action"
                onClick={scheduleWeek}
                disabled={schedulingWeek || unscheduledCount === 0}
                title="Put every remaining post in this week into your Buffer schedule"
                style={{ height: 36, padding: '0 14px' }}
              >
                <span>{schedulingWeek ? 'Scheduling…' : 'Schedule the week'}</span>
                {unscheduledCount > 0 && <span className="gr-count-badge">{unscheduledCount}</span>}
              </button>
            )}
          </div>
        </header>

        {/* 7-day 168-tick Cue Dial */}
        <WeekStrip
          weekDays={weekDays}
          drafts={drafts}
          emptySlots={emptySlots}
          channels={brand?.channels ?? []}
          sent={sent}
          approved={approved}
          removedInBuffer={removedInBuffer}
          selectedDay={selectedDay}
          selectedId={selectedId}
          hoveredId={hoveredId}
          viewMode={viewMode}
          nowInfo={nowInfo}
          onSelectDay={(idx) => setSelectedDay(idx)}
          onSelectPost={handleSelectPost}
          onOpenSlot={handleOpenSlot}
          onHoverPost={setHoveredId}
        />

        {/* Vertical Running Order */}
        <RunningOrder
          brand={brand}
          weekDays={weekDays}
          drafts={drafts}
          emptySlots={emptySlots}
          sent={sent}
          approved={approved}
          bufferPosts={bufferPosts}
          removedInBuffer={removedInBuffer}
          clientNotes={clientNotes}
          selectedId={selectedId}
          selectedDay={selectedDay}
          viewMode={viewMode}
          weekReady={weekReady}
          planning={planning}
          brandFailed={brandFailed}
          nowInfo={nowInfo}
          confirmDelete={confirmDelete}
          modalOpen={Boolean(composing) || tourOpen || postTourOpen}
          onSelectPost={handleSelectPost}
          onHoverPost={setHoveredId}
          onRequestDelete={requestDelete}
          onOpenSlot={handleOpenSlot}
          onPlanNextWeek={() => setOffset((o) => o + 1)}
          onPlanWithAi={() => {
            setStageMode('assistant')
            setStageOpen(true)
            void plan()
          }}
        />
      </section>

      {/* 3. Persistent 432px RightStage (Inspector <-> Assistant) */}
      <RightStage
        mode={stageMode}
        onModeChange={(next) => {
          setStageMode(next)
          setStageOpen(true)
        }}
        openMobile={stageOpen}
        onCloseMobile={() => setStageOpen(false)}
        brand={brand}
        selectedDraft={selectedDraft}
        queued={queued}
        atLimit={atLimit}
        dailyUsage={dailyUsage}
        notes={selectedNotes}
        focusNote={noteFocus}
        postState={selectedPostState}
        auditEvents={selectedDraft ? (auditMap[selectedDraft.id] ?? []) : []}
        shareUrl={
          brand?.accountType === 'client'
            ? brand.mode === 'real' && (brand.shareSlug || brand.shareId)
              ? `${typeof window !== 'undefined' ? window.location.origin : ''}/r/${brand.shareSlug || brand.shareId}`
              : (shareLink ?? linkUrl)
            : null
        }
        onReplyNote={async (postId: string, text: string) => {
          const targetId = brand?.shareSlug || brand?.shareId || shareId
          if (!targetId) return false
          const ownerName = readOwnerName() || brand?.ownerName || brand?.orgName || 'You'
          const tempId = `tmp-${Date.now()}`
          const optimistic = {
            id: tempId,
            authorName: ownerName,
            authorRole: 'owner' as const,
            text,
            createdAt: new Date().toISOString(),
          }
          setClientNotes((prev) => ({
            ...prev,
            [postId]: [...(prev[postId] ?? []), optimistic],
          }))
          try {
            const res = await fetch(`/api/review/${targetId}`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action: 'reply', postId, text, ownerName }),
            })
            const body = await res.json().catch(() => null)
            if (!res.ok || !body?.ok) {
              setClientNotes((prev) => ({
                ...prev,
                [postId]: (prev[postId] ?? []).filter((n) => n.id !== tempId),
              }))
              return false
            }
            if (body.note?.id) {
              setClientNotes((prev) => ({
                ...prev,
                [postId]: (prev[postId] ?? []).map((n) =>
                  n.id === tempId ? { ...body.note, authorRole: 'owner' as const } : n,
                ),
              }))
            }
            return true
          } catch {
            setClientNotes((prev) => ({
              ...prev,
              [postId]: (prev[postId] ?? []).filter((n) => n.id !== tempId),
            }))
            return false
          }
        }}
        draftCount={drafts.length}
        thread={thread}
        planning={planning}
        thinking={thinking}
        chat={chat}
        onChatChange={setChat}
        onAsk={ask}
        onDecide={decide}
        onPlan={() => void plan()}
        onClosePost={closeInspectorPost}
        onSendDraft={sendToReview}
        onUpdateDraft={handleUpdateDraft}
        onAddVariant={(variant) => {
          setDrafts((list) => (list.some((x) => x.id === variant.id) ? list : [...list, variant]))
          recordAudit(variant.id, 'drafted', 'ai', 'Adapted for channel')
        }}
        onEditDraft={(d) => {
          setEditingDraft(d)
          setComposing(new Date(d.dueAt))
        }}
        onPullDraft={(d) => void deleteDraft(d)}
        onCopyShare={(url) => {
          navigator.clipboard
            ?.writeText(url)
            .then(() => flash('Review link copied.', 2600, 'success'))
            .catch(() => flash('Could not copy link.', 3000, 'error'))
        }}
        animatePostSwap={animatePostSwap}
      />

      {composing && brand && (
        <Composer
          channels={brand.channels}
          defaultDate={composing}
          initialDraft={editingDraft ?? undefined}
          onClose={() => {
            setComposing(null)
            setEditingDraft(null)
          }}
          onSave={(added) => {
            if (editingDraft) {
              const target = editingDraft
              const primary = added.find((a) => a.channelId === target.channelId) ?? added[0]
              const extras = added.filter((a) => a !== primary)
              if (primary) {
                const updated: Draft = {
                  ...primary,
                  id: target.id,
                  source: target.source,
                }
                setDrafts((list) => [
                  ...list.map((d) => (d.id === target.id ? updated : d)),
                  ...extras,
                ])
                recordAudit(target.id, 'edited', 'owner', 'Edited in Composer')
              } else if (extras.length > 0) {
                setDrafts((list) => [...list, ...extras])
              }
              for (const extra of extras) {
                recordAudit(extra.id, 'drafted', 'owner', 'Added in Composer')
              }
              setSelectedId(target.id)
              setStageMode('post')
              setComposing(null)
              setEditingDraft(null)
              return
            }

            setDrafts((d) => [...d, ...added])
            setComposing(null)
            setEditingDraft(null)
            if (added[0]) {
              setSelectedId(added[0].id)
              setStageMode('post')
            }
            for (const item of added) {
              recordAudit(item.id, 'drafted', 'owner', 'Written in Composer')
            }
            setThread((t) => [
              ...t,
              {
                kind: 'agent' as const,
                id: `manual-${Date.now()}`,
                at: Date.now(),
                text: `Added ${added.length} ${added.length === 1 ? 'post' : 'posts'} you wrote. Inspect one before it goes anywhere.`,
              },
            ])
          }}
        />
      )}

      <style>{`
        .gr-week-shell {
          height: 100svh;
          display: grid;
          grid-template-columns: var(--gr-rail-col, 64px) minmax(0, 1fr) 440px;
          overflow: hidden;
          transition: grid-template-columns 240ms var(--gr-ease);
        }
        .gr-week-rail-slot {
          display: flex;
          min-width: 0;
          min-height: 0;
        }
        .gr-week-rail-slot > .gr-rail {
          width: 100%;
        }
        .gr-week-desk {
          min-width: 0;
          min-height: 0;
          display: flex;
          flex-direction: column;
          gap: 14px;
          padding: 16px 24px 0;
          overflow: hidden;
        }
        .gr-topbar {
          height: 36px;
          display: flex;
          align-items: center;
          gap: 10px;
          flex: 0 0 auto;
        }
        .gr-page-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
          flex: 0 0 auto;
        }
        .gr-head-left {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
          min-width: 0;
        }
        .gr-head-right {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }
        .gr-mobile-stage-btn {
          display: none;
        }
        @media (max-width: 1179px) {
          .gr-week-shell {
            grid-template-columns: var(--gr-rail-col, 64px) minmax(0, 1fr);
          }
          .gr-mobile-stage-btn {
            display: inline-flex;
          }
        }
        @media (max-width: 600px) {
          .gr-week-shell {
            grid-template-columns: minmax(0, 1fr) !important;
            grid-template-rows: minmax(0, 1fr) !important;
            padding-top: 52px;
            height: auto;
            min-height: 100svh;
            overflow: visible;
          }
          .gr-week-rail-slot {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            height: 52px;
            z-index: 60;
          }
          .gr-week-desk {
            padding: 12px 12px 24px;
            overflow: visible;
          }
          .gr-head-right {
            width: 100%;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .gr-week-shell {
            transition: none !important;
          }
        }
      `}</style>
    </main>
  )
}
