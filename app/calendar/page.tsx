'use client'

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from '@yusufceng1z/ding-react'
import Rail, { RAIL_COLLAPSED_KEY, readRailCollapsed } from '@/components/Rail'
import NotificationBell from '@/components/NotificationBell'
import PlatformIcon from '@/components/PlatformIcon'
import PostPreview from '@/components/PostPreview'
import Countdown from '@/components/Countdown'
import Composer from '@/components/Composer'
import MonthCalendarGrid, {
  type CalendarItem,
  type CalendarTone,
} from '@/components/MonthCalendarGrid'
import { type Draft } from '@/components/Preflight'
import { dateKeyInTz, fmtChannelTime, splitPostCopy } from '@/components/week/WeekStrip'
import { fallbackLimit, platform } from '@/lib/platforms'
import { readBrand, saveBrand } from '@/lib/client-store'
import { mondayIn, partsIn, zonedInstant } from '@/lib/tz'
import type { Brand } from '@/lib/data'
import type { PostEvent, PostEventKind, PostEventRole } from '@/lib/audit'

type Slot = {
  id: string
  rawId: string
  text: string
  dueAt: string
  service: string
  channelId: string
  channelName: string
  timeZone?: string
  imageUrl?: string
  pillar?: string
  source?: 'ai' | 'template' | 'manual'
  limit?: number
  thread?: string[]
  status: 'planned' | 'in-review' | 'scheduled' | 'sent' | 'error' | 'draft' | string
  isPlanned: boolean
  weekOffset?: number
  storageKey?: string
}

type DraftStorageEntry = {
  id: string
  channelId?: string
  service?: string
  channelName?: string
  dueAt?: string
  text?: string
  pillar?: string
  imageUrl?: string
  source?: 'ai' | 'template' | 'manual'
  limit?: number
  thread?: string[]
}

type InspectorTab = 'preview' | 'day' | 'history'

function monogram(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return 'GR'
  const letters =
    words.length === 1 ? words[0].slice(0, 2) : words[0][0] + words[words.length - 1][0]
  return letters.toUpperCase()
}

function toDayKeyLocal(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function dateFromDayKey(dayKey: string): Date | null {
  const parts = dayKey.split('-').map(Number)
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null
  return new Date(parts[0], parts[1] - 1, parts[2])
}

function fmtDateInTz(iso: string, timeZone?: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return 'Unscheduled'
  try {
    return d.toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      timeZone,
    })
  } catch {
    return d.toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    })
  }
}

function fmtDateTimeInTz(iso: string, timeZone?: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  try {
    const day = d.toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      timeZone,
    })
    const time = d.toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone,
    })
    return `${day}, ${time}`
  } catch {
    const day = d.toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    })
    const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
    return `${day}, ${time}`
  }
}

function fmtDayHeading(dayKey: string): string {
  const d = dateFromDayKey(dayKey)
  if (!d) return dayKey
  return d.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
}

function slotTone(s: Slot): { tone: CalendarTone; label: string } {
  if (s.status === 'error') return { tone: 'missed', label: 'Error' }
  if (s.status === 'in-review') return { tone: 'waiting', label: 'In review' }
  if (s.isPlanned || s.status === 'draft' || s.status === 'planned') {
    return { tone: 'draft', label: 'Planned draft' }
  }
  if (s.status === 'sent') return { tone: 'live', label: 'Published' }
  if (s.status === 'scheduled') return { tone: 'live', label: 'Scheduled' }
  return { tone: 'live', label: s.status || 'Live' }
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

function weekOffsetForInstant(dueAt: string, tz: string): number {
  const d = new Date(dueAt)
  if (Number.isNaN(d.getTime())) return 0
  try {
    const p = partsIn(tz, d)
    const mon0 = mondayIn(tz, 0)
    const targetMs = Date.UTC(p.year, p.monthIndex, p.day)
    const monMs = Date.UTC(mon0.year, mon0.monthIndex, mon0.day)
    const diffDays = Math.round((targetMs - monMs) / 86_400_000)
    return Math.max(0, Math.floor(diffDays / 7))
  } catch {
    return 0
  }
}

/**
 * The month, as a Gestalt broadcast desk.
 *
 * Shares the 52px rail dock, top identity bar, and 432px right-hand inspector
 * rhythm with /week so moving between them feels like changing lens inside one
 * instrument.
 */
export default function Calendar() {
  const router = useRouter()
  const baseId = useId()

  const [railCollapsed, setRailCollapsed] = useState(true)
  const [brand, setBrand] = useState<Brand | null>(null)
  const [brandStale, setBrandStale] = useState(false)
  const [brandFailed, setBrandFailed] = useState<{ message: string; retryAt?: number } | null>(null)
  const [loading, setLoading] = useState(true)

  const [cursor, setCursor] = useState(() => {
    const d = new Date()
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })
  const [direction, setDirection] = useState<-1 | 0 | 1>(0)
  const [channelFilter, setChannelFilter] = useState<string>('all')

  const [selected, setSelected] = useState<string | null>(null)
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null)
  const [mobileInspOpen, setMobileInspOpen] = useState(false)
  const [inspTab, setInspTab] = useState<InspectorTab>('preview')

  const [storageTick, setStorageTick] = useState(0)
  const [auditMap, setAuditMap] = useState<Record<string, PostEvent[]>>({})

  const [composingDate, setComposingDate] = useState<Date | null>(null)
  const [editingSlot, setEditingSlot] = useState<Slot | null>(null)

  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])

  useEffect(() => {
    setRailCollapsed(readRailCollapsed())
    const onStorage = (e: StorageEvent) => {
      if (e.key === RAIL_COLLAPSED_KEY) setRailCollapsed(readRailCollapsed())
      if (!e.key || e.key.startsWith('gr-week-')) setStorageTick((t) => t + 1)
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

  const loadBrandData = useCallback(async () => {
    setBrandFailed(null)
    const cached = readBrand()
    if (cached) {
      setBrand(cached)
      setBrandStale(true)
      setLoading(false)
    } else {
      setLoading(true)
    }

    try {
      const res = await fetch('/api/brand', { cache: 'no-store' })
      if (res.status === 401) {
        router.replace('/signin')
        return
      }
      if (res.status === 403) {
        router.replace('/signup')
        return
      }
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          message?: string
          retryAt?: number
        } | null
        if (cached) {
          setBrandStale(true)
        } else {
          setBrandFailed({
            message: body?.message ?? 'Greenroom could not read your calendar.',
            retryAt: body?.retryAt,
          })
        }
        return
      }

      const fresh = (await res.json()) as Brand
      saveBrand(fresh)
      setBrand(fresh)
      setBrandStale(false)
      setBrandFailed(null)
    } catch {
      if (cached) {
        setBrandStale(true)
      } else {
        setBrandFailed({
          message: 'Could not reach the server to load your calendar.',
        })
      }
    } finally {
      setLoading(false)
    }
  }, [router])

  useEffect(() => {
    void loadBrandData()
  }, [loadBrandData])

  const refreshAudit = useCallback(async () => {
    try {
      const r = await fetch('/api/audit', { cache: 'no-store' })
      if (!r.ok) return
      const body = (await r.json()) as { ok?: boolean; events?: Record<string, PostEvent[]> } | null
      if (body?.events && typeof body.events === 'object') {
        setAuditMap(body.events)
      }
    } catch {
      /* audit degrades silently */
    }
  }, [])

  useEffect(() => {
    if (!brand) return
    void refreshAudit()
  }, [brand, refreshAudit])

  const recordAudit = useCallback(
    (postId: string, kind: PostEventKind, actorRole: PostEventRole, detail?: string) => {
      const actor = brand?.ownerName && !/^my organi[sz]ation$/i.test(brand.ownerName)
        ? brand.ownerName
        : brand?.orgName || 'Owner'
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
    [brand?.ownerName, brand?.orgName],
  )

  useEffect(() => {
    if (!mobileInspOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileInspOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mobileInspOpen])

  const channelById = useMemo(() => {
    const m = new Map<string, { service: string; name: string; timezone: string }>()
    brand?.channels.forEach((c) =>
      m.set(c.id, { service: c.service, name: c.name, timezone: c.timezone }),
    )
    return m
  }, [brand])

  const primaryTz =
    brand?.channels[0]?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC'

  const weekScope = useMemo(
    () => (brand?.orgName ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'unscoped',
    [brand?.orgName],
  )

  const slots: Slot[] = useMemo(() => {
    const seen = new Set<string>()
    const history: Slot[] = (brand?.posts ?? [])
      .filter((p) => Boolean(p.dueAt))
      .map((p) => {
        seen.add(p.id)
        const ch = channelById.get(p.channelId)
        return {
          id: p.id,
          rawId: p.id,
          text: p.text,
          dueAt: p.dueAt as string,
          service: ch?.service ?? '',
          channelId: p.channelId,
          channelName: ch?.name ?? brand?.orgName ?? '',
          timeZone: ch?.timezone ?? primaryTz,
          pillar: p.pillar,
          status: p.status,
          isPlanned: p.status === 'draft',
        }
      })

    // Merge all scoped week drafts (`gr-week-drafts-${scope}-${offset}`) plus legacy fallback.
    const planned: Slot[] = []
    try {
      const scopedPrefix = `gr-week-drafts-${weekScope}-`
      const draftSources: Array<{ key: string; weekOffset?: number }> = []

      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i)
        if (!key) continue
        if (key.startsWith(scopedPrefix)) {
          const suffix = key.slice(scopedPrefix.length)
          const parsedOffset = Number(suffix)
          draftSources.push({
            key,
            weekOffset: Number.isFinite(parsedOffset) ? parsedOffset : undefined,
          })
        }
      }

      draftSources.sort((a, b) => (a.weekOffset ?? 999) - (b.weekOffset ?? 999))
      if (localStorage.getItem('gr-week-drafts')) {
        draftSources.push({ key: 'gr-week-drafts', weekOffset: undefined })
      }

      for (const src of draftSources) {
        const raw = localStorage.getItem(src.key)
        if (!raw) continue
        const parsed = JSON.parse(raw) as DraftStorageEntry[]
        if (!Array.isArray(parsed)) continue

        let sentIds = new Set<string>()
        if (src.weekOffset !== undefined) {
          try {
            const rawSent = localStorage.getItem(`gr-week-sent-${weekScope}-${src.weekOffset}`)
            const arr = rawSent ? (JSON.parse(rawSent) as string[]) : []
            if (Array.isArray(arr)) sentIds = new Set(arr)
          } catch {
            /* ignore malformed sent cache */
          }
        }

        for (const d of parsed) {
          if (!d?.id || !d?.dueAt || seen.has(d.id)) continue
          seen.add(d.id)
          const ch =
            (d.channelId ? channelById.get(d.channelId) : undefined) ??
            brand?.channels.find((c) => c.service === d.service && c.name === d.channelName)
          const isInReview = sentIds.has(d.id)
          planned.push({
            id: `planned-${d.id}`,
            rawId: d.id,
            text: d.text ?? '',
            dueAt: d.dueAt,
            service: d.service ?? ch?.service ?? '',
            channelId: d.channelId ?? '',
            channelName: d.channelName ?? ch?.name ?? brand?.orgName ?? '',
            timeZone: ch?.timezone ?? primaryTz,
            imageUrl: d.imageUrl,
            pillar: d.pillar,
            source: d.source ?? 'manual',
            limit: d.limit,
            thread: d.thread,
            status: isInReview ? 'in-review' : 'planned',
            isPlanned: !isInReview,
            weekOffset: src.weekOffset,
            storageKey: src.key,
          })
        }
      }
    } catch {
      /* a broken storage entry should not take the calendar down */
    }

    return [...history, ...planned].sort((a, b) => +new Date(a.dueAt) - +new Date(b.dueAt))
  }, [brand, channelById, primaryTz, weekScope, storageTick])

  const filteredSlots = useMemo(() => {
    if (channelFilter === 'all') return slots
    return slots.filter((s) => s.channelId === channelFilter)
  }, [slots, channelFilter])

  const slotById = useMemo(() => {
    const m = new Map<string, Slot>()
    for (const s of slots) m.set(s.id, s)
    return m
  }, [slots])

  const byDayKey = useMemo(() => {
    const m = new Map<string, Slot[]>()
    for (const s of filteredSlots) {
      const dk = dateKeyInTz(s.dueAt, s.timeZone ?? primaryTz)
      if (!dk) continue
      const bucket = m.get(dk)
      if (bucket) bucket.push(s)
      else m.set(dk, [s])
    }
    return m
  }, [filteredSlots, primaryTz])

  const calendarItems = useMemo<CalendarItem[]>(() => {
    return filteredSlots
      .map((s) => {
        const dk = dateKeyInTz(s.dueAt, s.timeZone ?? primaryTz)
        if (!dk) return null
        const meta = slotTone(s)
        const { title } = splitPostCopy(s.text)
        return {
          id: s.id,
          dayKey: dk,
          timeLabel: fmtChannelTime(s.dueAt, s.timeZone ?? primaryTz),
          service: s.service,
          channelName: s.channelName || platform(s.service).label,
          title,
          tone: meta.tone,
          statusLabel: meta.label,
        }
      })
      .filter((x): x is CalendarItem => x !== null)
  }, [filteredSlots, primaryTz])

  const year = cursor.getFullYear()
  const month = cursor.getMonth()
  const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}-`
  const today = new Date()
  const todayKey = dateKeyInTz(today, primaryTz) || toDayKeyLocal(today)
  const monthLabel = cursor.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
  const isCurrentMonth = year === today.getFullYear() && month === today.getMonth()

  const monthItems = useMemo(
    () => calendarItems.filter((item) => item.dayKey.startsWith(monthPrefix)),
    [calendarItems, monthPrefix],
  )

  const cadenceSummary = useMemo(() => {
    const liveCount = monthItems.filter((i) => i.tone === 'live' || i.tone === 'approved').length
    const reviewCount = monthItems.filter((i) => i.tone === 'waiting').length
    const plannedCount = monthItems.filter((i) => i.tone === 'draft').length
    const badges: Array<{ label: string; tone: CalendarTone }> = []
    if (liveCount > 0) badges.push({ label: `${liveCount} live`, tone: 'live' })
    if (reviewCount > 0) badges.push({ label: `${reviewCount} in review`, tone: 'waiting' })
    if (plannedCount > 0) badges.push({ label: `${plannedCount} planned`, tone: 'draft' })
    return {
      total: monthItems.length,
      badges,
    }
  }, [monthItems])

  const selectedSlot = selected ? (slotById.get(selected) ?? null) : null
  const activeDayKey = selectedSlot
    ? dateKeyInTz(selectedSlot.dueAt, selectedSlot.timeZone ?? primaryTz)
    : selectedDayKey
  const daySlots = useMemo(
    () => (activeDayKey ? (byDayKey.get(activeDayKey) ?? []) : []),
    [activeDayKey, byDayKey],
  )

  const selectedAudit = useMemo(() => {
    if (!selectedSlot) return []
    const raw = auditMap[selectedSlot.rawId] ?? []
    return [...raw].sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
  }, [selectedSlot, auditMap])

  const selectedDayDate = useMemo(
    () => (activeDayKey ? dateFromDayKey(activeDayKey) : null),
    [activeDayKey],
  )

  const openComposerForDate = useCallback(
    (date: Date) => {
      const ch =
        (channelFilter !== 'all'
          ? brand?.channels.find((c) => c.id === channelFilter)
          : undefined) ?? brand?.channels[0]
      const tz = ch?.timezone ?? primaryTz
      const defaultDate = zonedInstant(tz, date.getFullYear(), date.getMonth(), date.getDate(), 9, 0)
      setEditingSlot(null)
      setComposingDate(defaultDate)
    },
    [brand?.channels, channelFilter, primaryTz],
  )

  const openEditorForSlot = useCallback((slot: Slot) => {
    setEditingSlot(slot)
    const parsed = new Date(slot.dueAt)
    setComposingDate(Number.isNaN(parsed.getTime()) ? new Date() : parsed)
  }, [])

  const saveDraftsFromComposer = useCallback(
    (added: Draft[]) => {
      if (!brand) return
      const nowIso = new Date().toISOString()

      // If editing an existing planned draft, remove the previous entry first.
      if (editingSlot) {
        const oldKey =
          editingSlot.storageKey ??
          (editingSlot.weekOffset !== undefined
            ? `gr-week-drafts-${weekScope}-${editingSlot.weekOffset}`
            : 'gr-week-drafts')
        try {
          const rawOld = localStorage.getItem(oldKey)
          const parsedOld = rawOld ? (JSON.parse(rawOld) as DraftStorageEntry[]) : []
          if (Array.isArray(parsedOld)) {
            const remaining = parsedOld.filter((entry) => entry?.id !== editingSlot.rawId)
            if (remaining.length > 0) {
              localStorage.setItem(oldKey, JSON.stringify(remaining))
              if (editingSlot.weekOffset !== undefined) {
                localStorage.setItem(`gr-week-saved-${weekScope}-${editingSlot.weekOffset}`, nowIso)
              }
            } else {
              localStorage.removeItem(oldKey)
              if (editingSlot.weekOffset !== undefined) {
                localStorage.removeItem(`gr-week-sent-${weekScope}-${editingSlot.weekOffset}`)
                localStorage.removeItem(`gr-week-items-${weekScope}-${editingSlot.weekOffset}`)
                localStorage.removeItem(`gr-week-saved-${weekScope}-${editingSlot.weekOffset}`)
              }
            }
          }
        } catch {
          /* ignore malformed storage */
        }
      }

      const byOffset = new Map<number, Draft[]>()
      for (const d of added) {
        const tz = channelById.get(d.channelId)?.timezone ?? primaryTz
        const off = weekOffsetForInstant(d.dueAt, tz)
        const list = byOffset.get(off)
        if (list) list.push(d)
        else byOffset.set(off, [d])
      }

      for (const [off, entries] of byOffset.entries()) {
        const key = `gr-week-drafts-${weekScope}-${off}`
        const savedKey = `gr-week-saved-${weekScope}-${off}`
        try {
          const raw = localStorage.getItem(key)
          const existing = raw ? (JSON.parse(raw) as DraftStorageEntry[]) : []
          const list = Array.isArray(existing) ? existing : []
          const entryIds = new Set(entries.map((e) => e.id))
          const merged = [...list.filter((e) => e?.id && !entryIds.has(e.id)), ...entries]
          localStorage.setItem(key, JSON.stringify(merged))
          localStorage.setItem(savedKey, nowIso)
        } catch {
          /* storage may be full */
        }
      }

      for (const d of added) {
        const isEdited = Boolean(editingSlot && d.id === editingSlot.rawId)
        recordAudit(
          d.id,
          isEdited ? 'edited' : 'drafted',
          'owner',
          isEdited ? 'Edited from Calendar' : 'Written from Calendar',
        )
      }

      setStorageTick((t) => t + 1)
      if (added[0]) {
        const tz = channelById.get(added[0].channelId)?.timezone ?? primaryTz
        const dk = dateKeyInTz(added[0].dueAt, tz)
        if (dk) setSelectedDayKey(dk)
        setSelected(`planned-${added[0].id}`)
        setInspTab('preview')
        setMobileInspOpen(true)
        const targetDate = new Date(added[0].dueAt)
        if (!Number.isNaN(targetDate.getTime())) {
          setDirection(0)
          setCursor(new Date(targetDate.getFullYear(), targetDate.getMonth(), 1))
        }
      }

      toast.success(
        editingSlot
          ? 'Post updated.'
          : added.length === 1
            ? 'Post added to your plan.'
            : `${added.length} posts added to your plan.`,
      )
      setComposingDate(null)
      setEditingSlot(null)
    },
    [brand, channelById, editingSlot, primaryTz, recordAudit, weekScope],
  )

  const handleSelectItem = useCallback((item: CalendarItem) => {
    setSelected(item.id)
    setSelectedDayKey(item.dayKey)
    setInspTab('preview')
    setMobileInspOpen(true)
  }, [])

  const handleSelectDay = useCallback(
    (dayKey: string) => {
      setSelectedDayKey(dayKey)
      const list = byDayKey.get(dayKey) ?? []
      if (list.length > 0) {
        if (!selected || !list.some((s) => s.id === selected)) {
          setSelected(list[0].id)
        }
        setInspTab((prev) => (prev === 'history' ? 'preview' : prev))
      } else {
        setSelected(null)
        setInspTab('day')
      }
      setMobileInspOpen(true)
    },
    [byDayKey, selected],
  )

  function moveMonth(delta: -1 | 1) {
    setDirection(delta)
    setCursor(new Date(year, month + delta, 1))
  }

  function jumpToday() {
    const targetYear = today.getFullYear()
    const targetMonth = today.getMonth()
    const nextDir: -1 | 0 | 1 =
      targetYear * 12 + targetMonth < year * 12 + month
        ? -1
        : targetYear * 12 + targetMonth > year * 12 + month
          ? 1
          : 0
    setDirection(nextDir)
    setCursor(new Date(targetYear, targetMonth, 1))
    setSelectedDayKey(todayKey)
  }

  const tabs: Array<{ id: InspectorTab; label: string; badge?: number }> = [
    { id: 'preview', label: 'Preview' },
    { id: 'day', label: `Day (${daySlots.length})` },
    {
      id: 'history',
      label: 'History',
      badge: selectedAudit.length > 0 ? selectedAudit.length : undefined,
    },
  ]
  const tabIndex = Math.max(
    0,
    tabs.findIndex((t) => t.id === inspTab),
  )

  function handleTabKeyDown(e: React.KeyboardEvent<HTMLButtonElement>, idx: number) {
    let next = -1
    if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length
    else if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = tabs.length - 1
    if (next < 0) return
    e.preventDefault()
    setInspTab(tabs[next].id)
    tabRefs.current[next]?.focus()
  }

  const orgDisplayName = brand?.orgName || 'Your workspace'

  const weekLink = selectedSlot
    ? selectedSlot.isPlanned || selectedSlot.status === 'in-review'
      ? selectedSlot.weekOffset !== undefined && selectedSlot.weekOffset > 0
        ? `/week?w=${selectedSlot.weekOffset}&post=${encodeURIComponent(selectedSlot.rawId)}`
        : `/week?post=${encodeURIComponent(selectedSlot.rawId)}`
      : '/week'
    : '/week'

  const selectedMeta = selectedSlot ? slotTone(selectedSlot) : null
  const selectedSplit = selectedSlot ? splitPostCopy(selectedSlot.text) : null
  const selectedLimit = selectedSlot
    ? selectedSlot.limit || fallbackLimit(selectedSlot.service)
    : 0
  const selectedChars = selectedSlot ? selectedSlot.text.length : 0

  const composerInitialDraft: Draft | undefined = editingSlot
    ? {
        id: editingSlot.rawId,
        channelId: editingSlot.channelId,
        service: editingSlot.service,
        channelName: editingSlot.channelName,
        dueAt: editingSlot.dueAt,
        text: editingSlot.text,
        pillar: editingSlot.pillar || 'Opinion',
        limit: editingSlot.limit || fallbackLimit(editingSlot.service),
        chars: editingSlot.text.length,
        source: editingSlot.source ?? 'manual',
        imageUrl: editingSlot.imageUrl,
        thread: editingSlot.thread,
      }
    : undefined

  return (
    <main
      className="gr-cal-shell"
      style={{
        ['--gr-rail-col' as string]: `${railCollapsed ? 64 : 236}px`,
      }}
    >
      {/* 1. Shared 52px / 236px Rail */}
      <div className="gr-cal-rail-slot">
        <Rail
          brand={brand}
          collapsed={railCollapsed}
          onToggle={toggleRail}
          onNewPost={() => openComposerForDate(selectedDayDate ?? new Date())}
          onToggleAssistant={() => router.push('/week?assistant=1')}
        />
      </div>

      {/* 2. Calendar Desk */}
      <section className="gr-cal-desk">
        {/* Top identity bar (matches /week pixel-for-pixel) */}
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
                boxShadow:
                  'inset 0 1px 0 rgba(255,255,255,0.16), inset 0 0 0 1px var(--line)',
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
              <button
                type="button"
                className="gr-chip"
                data-tone="wait"
                onClick={() => void loadBrandData()}
                title="Showing cached account data — click to retry sync"
              >
                Syncing
              </button>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginLeft: 'auto',
              flex: '0 0 auto',
            }}
          >
            {brand?.accountType === 'client' && <NotificationBell />}
            <button
              type="button"
              className="btn-ghost gr-cal-mobile-insp-btn"
              onClick={() => setMobileInspOpen(true)}
              style={{ height: 32, padding: '0 10px', fontSize: 'var(--gr-fs-s)' }}
            >
              Inspector
            </button>
          </div>
        </div>

        {/* Page head: Month title, < > Today, channel filters, + New, Open Week */}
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
              {monthLabel}
            </h1>

            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => moveMonth(-1)}
                aria-label="Previous month"
                style={{
                  width: 32,
                  height: 32,
                  padding: 0,
                  borderRadius: 'var(--gr-r-ctl)',
                }}
              >
                ‹
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => moveMonth(1)}
                aria-label="Next month"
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
                onClick={jumpToday}
                disabled={isCurrentMonth}
                style={{
                  height: 32,
                  padding: '0 10px',
                  fontSize: 'var(--gr-fs-m)',
                  borderRadius: 'var(--gr-r-ctl)',
                  color: isCurrentMonth ? 'var(--ink)' : 'var(--ink-muted)',
                  opacity: isCurrentMonth ? 0.55 : 1,
                }}
              >
                Today
              </button>
            </div>
          </div>

          <div className="gr-head-right">
            {brand && brand.channels.length > 0 && (
              <div
                className="gr-cal-filters"
                role="group"
                aria-label="Filter by channel"
              >
                <button
                  type="button"
                  className="gr-cal-filter-pill"
                  aria-pressed={channelFilter === 'all'}
                  onClick={() => setChannelFilter('all')}
                >
                  All
                </button>
                {brand.channels.map((ch) => {
                  const active = channelFilter === ch.id
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      className="gr-cal-filter-pill"
                      aria-pressed={active}
                      onClick={() => setChannelFilter((prev) => (prev === ch.id ? 'all' : ch.id))}
                      title={`${platform(ch.service).label} · ${ch.name}`}
                    >
                      <PlatformIcon service={ch.service} size={12} />
                      <span>{platform(ch.service).label}</span>
                    </button>
                  )
                })}
              </div>
            )}

            <button
              type="button"
              className="btn-ghost"
              onClick={() => openComposerForDate(selectedDayDate ?? new Date())}
              disabled={!brand || brand.channels.length === 0}
              style={{ height: 36, padding: '0 12px' }}
            >
              + New
            </button>

            <Link
              href="/week"
              className="btn"
              style={{ height: 36, padding: '0 14px' }}
            >
              Open Week
            </Link>
          </div>
        </header>

        {/* Calendar Body */}
        <div className="gr-cal-scroll">
          {brandFailed && !brand ? (
            <div style={{ padding: '8px 0' }}>
              <div
                role="alert"
                className="card"
                style={{
                  padding: '20px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  flexWrap: 'wrap',
                  maxWidth: 560,
                }}
              >
                <div style={{ flex: '1 1 240px', minWidth: 0 }}>
                  <div style={{ fontSize: 'var(--gr-fs-m)', fontWeight: 600, color: 'var(--ink)' }}>
                    {brandFailed.retryAt ? 'Buffer is busy' : 'Could not load your calendar'}
                  </div>
                  <p
                    style={{
                      marginTop: 4,
                      fontSize: 'var(--gr-fs-s)',
                      color: 'var(--ink-muted)',
                      lineHeight: 1.5,
                    }}
                  >
                    {brandFailed.retryAt ? (
                      <Countdown retryAt={brandFailed.retryAt} />
                    ) : (
                      brandFailed.message
                    )}
                  </p>
                </div>
                <button type="button" className="btn" onClick={() => void loadBrandData()}>
                  Try again
                </button>
              </div>
            </div>
          ) : loading && !brand ? (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
                gap: 6,
              }}
              aria-hidden="true"
            >
              {Array.from({ length: 14 }, (_, i) => (
                <div
                  key={i}
                  className="skeleton"
                  style={{ height: 104, borderRadius: 'var(--gr-r-card)' }}
                />
              ))}
            </div>
          ) : (
            <MonthCalendarGrid
              year={year}
              month={month}
              todayKey={todayKey}
              items={calendarItems}
              selectedItemId={selected}
              selectedDayKey={activeDayKey}
              onSelectItem={handleSelectItem}
              onSelectDay={handleSelectDay}
              onAddForDay={
                brand && brand.channels.length > 0
                  ? (_dk, date) => openComposerForDate(date)
                  : undefined
              }
              direction={direction}
              cadenceSummary={cadenceSummary}
            />
          )}
        </div>
      </section>

      {/* Mobile Drawer Backdrop */}
      <div
        className="gr-cal-backdrop"
        data-open={mobileInspOpen ? 'true' : 'false'}
        aria-hidden="true"
        onClick={() => setMobileInspOpen(false)}
      />

      {/* 3. Matching 432px Right-Hand Gestalt Inspector Panel */}
      <aside
        className="gr-panel gr-cal-insp"
        data-mobile-open={mobileInspOpen ? 'true' : 'false'}
        aria-label="Post inspector"
      >
        {selectedSlot && selectedMeta && selectedSplit ? (
          <div key={selectedSlot.id} className="gr-swap-in gr-cal-insp-inner">
            {/* Header */}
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
                  <PlatformIcon service={selectedSlot.service} size={13} />
                </span>
                <div style={{ minWidth: 0, display: 'flex', alignItems: 'baseline', gap: 6 }}>
                  <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--ink)' }}>
                    {platform(selectedSlot.service).label}
                  </span>
                  {selectedSlot.channelName && (
                    <span
                      style={{
                        fontSize: 12,
                        color: 'var(--ink-subtle)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {selectedSlot.channelName}
                    </span>
                  )}
                </div>

                <div
                  style={{
                    marginLeft: 'auto',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    flex: '0 0 auto',
                  }}
                >
                  <StatusChip status={selectedSlot.status} isPlanned={selectedSlot.isPlanned} />
                  <button
                    type="button"
                    className="btn-ghost gr-cal-close"
                    onClick={() => setMobileInspOpen(false)}
                    aria-label="Close inspector"
                  >
                    ×
                  </button>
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
                {selectedSplit.title}
              </h2>
              <p
                style={{
                  marginTop: 4,
                  fontSize: 12,
                  color: 'var(--ink-muted)',
                  lineHeight: 1.4,
                }}
              >
                {fmtDateInTz(selectedSlot.dueAt, selectedSlot.timeZone)},{' '}
                {fmtChannelTime(selectedSlot.dueAt, selectedSlot.timeZone)}
                {selectedSlot.timeZone
                  ? ` · ${selectedSlot.timeZone.replace(/_/g, ' ')}`
                  : ''}
                {selectedSlot.pillar ? ` · ${selectedSlot.pillar}` : ''}
              </p>
            </header>

            {/* 3 Accessible Tabs with Sliding Indicator */}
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
                boxShadow:
                  'inset 0 0 0 1px var(--line), inset 0 1px 2px color-mix(in srgb, var(--ink) 16%, transparent)',
                flex: '0 0 auto',
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: 3,
                  top: 3,
                  bottom: 3,
                  width: 'calc((100% - 6px) / 3)',
                  borderRadius: 'var(--gr-r-in)',
                  background: 'var(--gr-lift-3)',
                  boxShadow:
                    'inset 0 0 0 1px var(--line), inset 0 1px 0 var(--gr-hi)',
                  transform: `translateX(${tabIndex * 100}%)`,
                  transition: 'transform 220ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1))',
                  pointerEvents: 'none',
                }}
              />
              {tabs.map((t, idx) => {
                const isActive = inspTab === t.id
                return (
                  <button
                    key={t.id}
                    ref={(el) => {
                      tabRefs.current[idx] = el
                    }}
                    id={`${baseId}-tab-${t.id}`}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    tabIndex={isActive ? 0 : -1}
                    onClick={() => setInspTab(t.id)}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                    style={{
                      position: 'relative',
                      zIndex: 1,
                      minHeight: 30,
                      padding: '0 6px',
                      border: 0,
                      borderRadius: 'var(--gr-r-in)',
                      background: 'transparent',
                      color: isActive ? 'var(--ink)' : 'var(--ink-muted)',
                      fontSize: 13,
                      fontWeight: 500,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 5,
                      whiteSpace: 'nowrap',
                      transition:
                        'color 150ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1))',
                    }}
                  >
                    <span>{t.label}</span>
                    {t.badge !== undefined && (
                      <span
                        style={{
                          fontSize: 11,
                          fontVariantNumeric: 'tabular-nums',
                          color: isActive ? 'var(--ink-muted)' : 'var(--ink-subtle)',
                        }}
                      >
                        {t.badge}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>

            {/* Scrollable Body */}
            <div style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', padding: '16px 20px' }}>
              {inspTab === 'preview' && (
                <div
                  key="tab-preview"
                  role="tabpanel"
                  aria-labelledby={`${baseId}-tab-preview`}
                  className="gr-swap-in"
                  style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
                >
                  <PostPreview
                    expandable
                    service={selectedSlot.service}
                    channelName={selectedSlot.channelName}
                    text={selectedSlot.text}
                    imageUrl={selectedSlot.imageUrl}
                    dueAt={selectedSlot.dueAt}
                    timeZone={selectedSlot.timeZone}
                  />

                  <div
                    style={{
                      padding: '10px 12px',
                      borderRadius: 'var(--gr-r-card)',
                      background: 'var(--gr-lift-1)',
                      boxShadow: 'inset 0 0 0 1px var(--line)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      flexWrap: 'wrap',
                      fontSize: 12.5,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ color: 'var(--ink-subtle)' }}>Pillar</span>
                      <span className="gr-chip">
                        {selectedSlot.pillar || 'Unassigned'}
                      </span>
                    </div>
                    <span
                      style={{
                        fontVariantNumeric: 'tabular-nums',
                        color:
                          selectedChars > selectedLimit
                            ? 'var(--stop)'
                            : 'var(--ink-muted)',
                      }}
                    >
                      {selectedChars.toLocaleString()} / {selectedLimit.toLocaleString()} chars
                    </span>
                  </div>
                </div>
              )}

              {inspTab === 'day' && (
                <div
                  key="tab-day"
                  role="tabpanel"
                  aria-labelledby={`${baseId}-tab-day`}
                  className="gr-swap-in"
                  style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                    }}
                  >
                    <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-subtle)' }}>
                      {activeDayKey ? fmtDayHeading(activeDayKey) : 'Selected day'}
                    </span>
                    {selectedDayDate && brand && brand.channels.length > 0 && (
                      <button
                        type="button"
                        className="btn-ghost"
                        onClick={() => openComposerForDate(selectedDayDate)}
                        style={{ height: 28, padding: '0 10px', fontSize: 12 }}
                      >
                        + Add post on this day
                      </button>
                    )}
                  </div>

                  {daySlots.length === 0 ? (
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
                      No posts scheduled for this day yet.
                    </div>
                  ) : (
                    <ol className="gr-cal-spine">
                      {daySlots.map((s) => {
                        const isCur = s.id === selectedSlot.id
                        const m = slotTone(s)
                        const { title } = splitPostCopy(s.text)
                        return (
                          <li key={s.id} className="gr-cal-spine-item">
                            <button
                              type="button"
                              className="gr-cal-spine-row"
                              data-active={isCur ? 'true' : 'false'}
                              onClick={() => setSelected(s.id)}
                            >
                              <span className="gr-cal-spine-dot" data-tone={m.tone} aria-hidden="true" />
                              <span className="gr-cal-spine-time">
                                {fmtChannelTime(s.dueAt, s.timeZone ?? primaryTz)}
                              </span>
                              <PlatformIcon service={s.service} size={13} />
                              <span className="gr-cal-spine-title">{title}</span>
                              <span className="gr-cal-spine-status">{m.label}</span>
                            </button>
                          </li>
                        )
                      })}
                    </ol>
                  )}
                </div>
              )}

              {inspTab === 'history' && (
                <div
                  key="tab-history"
                  role="tabpanel"
                  aria-labelledby={`${baseId}-tab-history`}
                  className="gr-swap-in"
                >
                  {selectedAudit.length === 0 ? (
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
                      {selectedAudit.length > 1 && (
                        <span
                          aria-hidden="true"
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
                      {selectedAudit.map((ev, idx) => {
                        const top = idx === 0
                        return (
                          <li
                            key={ev.id}
                            style={{
                              display: 'grid',
                              gridTemplateColumns: '16px minmax(0, 1fr)',
                              columnGap: 12,
                              paddingBottom: idx === selectedAudit.length - 1 ? 0 : 16,
                            }}
                          >
                            <span
                              aria-hidden="true"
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
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'baseline',
                                  justifyContent: 'space-between',
                                  gap: 8,
                                }}
                              >
                                <span
                                  style={{
                                    fontSize: 13,
                                    fontWeight: top ? 500 : 400,
                                    color: top ? 'var(--ink)' : 'var(--ink-muted)',
                                    lineHeight: 1.4,
                                  }}
                                >
                                  {formatEventLabel(ev, selectedSlot.service)}
                                </span>
                                <span
                                  style={{
                                    fontSize: 11.5,
                                    color: 'var(--ink-subtle)',
                                    whiteSpace: 'nowrap',
                                    fontVariantNumeric: 'tabular-nums',
                                  }}
                                >
                                  {fmtDateTimeInTz(ev.at, selectedSlot.timeZone)}
                                </span>
                              </div>
                              {ev.detail && (
                                <p
                                  style={{
                                    marginTop: 2,
                                    fontSize: 12,
                                    color: 'var(--ink-subtle)',
                                    lineHeight: 1.4,
                                  }}
                                >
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
              )}
            </div>

            {/* Pinned Action Tray (44px, 8px radius) */}
            <footer
              style={{
                padding: 12,
                borderTop: '1px solid var(--line)',
                background: 'var(--surface)',
                display: 'grid',
                gridTemplateColumns: selectedSlot.isPlanned ? '1fr 1fr' : '1fr',
                gap: 8,
                flex: '0 0 auto',
              }}
            >
              {selectedSlot.isPlanned ? (
                <>
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => openEditorForSlot(selectedSlot)}
                    style={{ height: 44, borderRadius: 'var(--gr-r-ctl)', padding: '0 14px' }}
                  >
                    Edit post
                  </button>
                  <Link
                    href={weekLink}
                    className="btn"
                    style={{ height: 44, borderRadius: 'var(--gr-r-ctl)', padding: '0 14px' }}
                  >
                    Open in Week
                  </Link>
                </>
              ) : (
                <Link
                  href={weekLink}
                  className="btn-ghost"
                  style={{ height: 44, borderRadius: 'var(--gr-r-ctl)', padding: '0 14px' }}
                >
                  Open in Week
                </Link>
              )}
            </footer>
          </div>
        ) : (
          <div className="gr-cal-empty-insp">
            <header
              style={{
                padding: '18px 20px 14px',
                boxShadow: 'inset 0 -1px 0 var(--line)',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <span style={{ fontSize: 'var(--gr-fs-m)', fontWeight: 600, color: 'var(--ink)' }}>
                {activeDayKey ? fmtDayHeading(activeDayKey) : monthLabel}
              </span>
              <span className="gr-chip" style={{ marginLeft: 'auto' }}>
                {activeDayKey
                  ? `${daySlots.length} ${daySlots.length === 1 ? 'post' : 'posts'}`
                  : `${cadenceSummary.total} ${cadenceSummary.total === 1 ? 'post' : 'posts'}`}
              </span>
              <button
                type="button"
                className="btn-ghost gr-cal-close"
                onClick={() => setMobileInspOpen(false)}
                aria-label="Close inspector"
              >
                ×
              </button>
            </header>

            <div
              style={{
                flex: 1,
                minHeight: 0,
                overflowY: 'auto',
                padding: '16px 20px',
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
              }}
            >
              <div
                style={{
                  borderRadius: 'var(--gr-r-card)',
                  background: 'var(--gr-lift-1)',
                  boxShadow: 'inset 0 0 0 1px var(--line)',
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="gr-lamp gr-lamp-wait" />
                  <span style={{ fontSize: 'var(--gr-fs-s)', fontWeight: 600, color: 'var(--ink-muted)' }}>
                    {activeDayKey ? 'Day open' : 'Inspector ready'}
                  </span>
                </div>
                <p style={{ fontSize: 'var(--gr-fs-m)', color: 'var(--ink)', lineHeight: 1.5 }}>
                  {activeDayKey
                    ? 'Nothing scheduled on this day yet. Add a post directly onto this slot or pick another day.'
                    : 'Select any post on the calendar to inspect its preview, day running order, and history.'}
                </p>
                {brand && brand.channels.length > 0 && (
                  <button
                    type="button"
                    className="btn"
                    onClick={() => openComposerForDate(selectedDayDate ?? new Date())}
                    style={{ alignSelf: 'flex-start' }}
                  >
                    {activeDayKey ? '+ Add post on this day' : '+ New post'}
                  </button>
                )}
              </div>

              {cadenceSummary.badges.length > 0 && (
                <div
                  style={{
                    padding: 14,
                    borderRadius: 'var(--gr-r-card)',
                    background: 'var(--gr-lift-1)',
                    boxShadow: 'inset 0 0 0 1px var(--line)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <span style={{ fontSize: 'var(--gr-fs-s)', fontWeight: 600, color: 'var(--ink-subtle)' }}>
                    {monthLabel} cadence
                  </span>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {cadenceSummary.badges.map((b, idx) => (
                      <span key={`${b.tone}-${idx}`} className="gr-chip" data-tone={b.tone === 'live' ? 'ok' : b.tone === 'waiting' ? 'wait' : undefined}>
                        {b.label}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <footer
              style={{
                padding: 12,
                borderTop: '1px solid var(--line)',
                background: 'var(--surface)',
                flex: '0 0 auto',
              }}
            >
              <Link
                href="/week"
                className="btn-ghost"
                style={{ width: '100%', height: 44, borderRadius: 'var(--gr-r-ctl)' }}
              >
                Open Week
              </Link>
            </footer>
          </div>
        )}
      </aside>

      {composingDate && brand && (
        <Composer
          channels={brand.channels}
          defaultDate={composingDate}
          initialDraft={composerInitialDraft}
          onClose={() => {
            setComposingDate(null)
            setEditingSlot(null)
          }}
          onSave={saveDraftsFromComposer}
        />
      )}

      <style>{`
        .gr-cal-shell {
          height: 100svh;
          display: grid;
          grid-template-columns: var(--gr-rail-col, 64px) minmax(0, 1fr) 440px;
          overflow: hidden;
          transition: grid-template-columns 240ms var(--ease-emil-out, var(--gr-ease));
        }
        .gr-cal-rail-slot {
          display: flex;
          min-width: 0;
          min-height: 0;
        }
        .gr-cal-rail-slot > .gr-rail {
          width: 100%;
        }
        .gr-cal-desk {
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
          min-width: 0;
        }
        .gr-cal-filters {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          flex-wrap: wrap;
          min-width: 0;
        }
        .gr-cal-filter-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          height: 32px;
          padding: 0 10px;
          border: 0;
          border-radius: var(--gr-r-ctl);
          background: var(--gr-lift-1);
          box-shadow: inset 0 0 0 1px var(--line);
          color: var(--ink-muted);
          font-size: var(--gr-fs-s);
          font-weight: 500;
          white-space: nowrap;
          transition:
            transform 140ms var(--ease-emil-out, var(--gr-ease)),
            background-color 140ms var(--ease-emil-out, var(--gr-ease)),
            color 140ms var(--ease-emil-out, var(--gr-ease)),
            box-shadow 140ms var(--ease-emil-out, var(--gr-ease));
        }
        @media (hover: hover) and (pointer: fine) {
          .gr-cal-filter-pill:hover {
            background: var(--gr-lift-2);
            color: var(--ink);
          }
        }
        .gr-cal-filter-pill:active {
          transform: scale(0.97);
        }
        .gr-cal-filter-pill[aria-pressed='true'] {
          background: var(--gr-lift-3);
          color: var(--ink);
          box-shadow:
            inset 0 0 0 1px var(--line-2),
            inset 0 1px 0 var(--gr-hi);
        }
        .gr-cal-scroll {
          flex: 1;
          min-height: 0;
          min-width: 0;
          overflow-y: auto;
          overflow-x: hidden;
          padding-bottom: 24px;
        }
        .gr-cal-mobile-insp-btn {
          display: none;
        }

        /* Inspector Panel */
        .gr-cal-insp {
          position: sticky;
          top: 8px;
          height: calc(100svh - 16px);
          margin: 8px 8px 8px 0;
          width: 432px;
          display: flex;
          flex-direction: column;
          min-width: 0;
          min-height: 0;
          overflow: hidden;
        }
        .gr-cal-insp-inner,
        .gr-cal-empty-insp {
          display: flex;
          flex-direction: column;
          flex: 1;
          min-height: 0;
          overflow: hidden;
        }
        .gr-cal-close {
          display: none;
          width: 32px;
          height: 32px;
          padding: 0;
          border-radius: var(--gr-r-ctl);
          font-size: 16px;
          line-height: 1;
        }
        .gr-cal-backdrop {
          display: none;
        }

        /* Day tab vertical mini running-order spine */
        .gr-cal-spine {
          position: relative;
          list-style: none;
          padding: 0;
          margin: 0;
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .gr-cal-spine-item {
          min-width: 0;
        }
        .gr-cal-spine-row {
          width: 100%;
          min-width: 0;
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 9px 10px;
          border: 0;
          border-radius: var(--gr-r-card);
          background: var(--gr-lift-1);
          box-shadow: inset 0 0 0 1px var(--line);
          color: var(--ink);
          text-align: left;
          transition:
            transform 140ms var(--ease-emil-out, var(--gr-ease)),
            background-color 140ms var(--ease-emil-out, var(--gr-ease)),
            box-shadow 140ms var(--ease-emil-out, var(--gr-ease));
        }
        @media (hover: hover) and (pointer: fine) {
          .gr-cal-spine-row:hover {
            background: var(--gr-lift-2);
            box-shadow: inset 0 0 0 1px var(--line-2);
          }
        }
        .gr-cal-spine-row:active {
          transform: scale(0.985);
        }
        .gr-cal-spine-row[data-active='true'] {
          background: var(--gr-selected);
          box-shadow:
            inset 0 0 0 1px var(--line-2),
            inset 0 1px 0 var(--gr-hi);
        }
        .gr-cal-spine-dot {
          width: 7px;
          height: 7px;
          border-radius: 999px;
          flex: 0 0 auto;
          background: var(--ink-subtle);
        }
        .gr-cal-spine-dot[data-tone='live'],
        .gr-cal-spine-dot[data-tone='approved'] {
          background: var(--ok);
        }
        .gr-cal-spine-dot[data-tone='waiting'] {
          background: var(--lamp-wait);
        }
        .gr-cal-spine-dot[data-tone='draft'] {
          background: transparent;
          border: 1.5px dashed var(--ink-muted);
        }
        .gr-cal-spine-dot[data-tone='missed'] {
          background: var(--stop);
        }
        .gr-cal-spine-time {
          flex: 0 0 auto;
          font-size: 12px;
          font-variant-numeric: tabular-nums;
          color: var(--ink-muted);
        }
        .gr-cal-spine-title {
          flex: 1 1 auto;
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          font-size: 13px;
          font-weight: 500;
          color: var(--ink);
        }
        .gr-cal-spine-status {
          flex: 0 0 auto;
          font-size: 11px;
          color: var(--ink-subtle);
          white-space: nowrap;
        }

        @media (max-width: 1179px) {
          .gr-cal-shell {
            grid-template-columns: var(--gr-rail-col, 64px) minmax(0, 1fr);
          }
          .gr-cal-mobile-insp-btn {
            display: inline-flex;
          }
          .gr-cal-backdrop {
            display: block;
            position: fixed;
            inset: 0;
            z-index: 70;
            background: color-mix(in srgb, var(--ground) 68%, transparent);
            backdrop-filter: blur(2px);
            opacity: 0;
            pointer-events: none;
            transition: opacity 200ms var(--ease-emil-drawer, cubic-bezier(0.32, 0.72, 0, 1));
          }
          .gr-cal-backdrop[data-open='true'] {
            opacity: 1;
            pointer-events: auto;
            transition: opacity 280ms var(--ease-emil-drawer, cubic-bezier(0.32, 0.72, 0, 1));
          }
          .gr-cal-insp {
            position: fixed;
            top: 8px;
            right: 8px;
            bottom: 8px;
            z-index: 75;
            margin: 0;
            height: calc(100svh - 16px);
            width: min(432px, calc(100vw - 16px));
            transform: translateX(calc(100% + 24px));
            transition: transform 200ms var(--ease-emil-drawer, cubic-bezier(0.32, 0.72, 0, 1));
            pointer-events: none;
          }
          .gr-cal-insp[data-mobile-open='true'] {
            transform: translateX(0);
            transition: transform 280ms var(--ease-emil-drawer, cubic-bezier(0.32, 0.72, 0, 1));
            pointer-events: auto;
          }
          .gr-cal-close {
            display: inline-grid;
            place-items: center;
          }
        }

        @media (max-width: 600px) {
          .gr-cal-shell {
            grid-template-columns: minmax(0, 1fr) !important;
            grid-template-rows: minmax(0, 1fr) !important;
            padding-top: 52px;
            height: auto;
            min-height: 100svh;
            overflow: visible;
          }
          .gr-cal-rail-slot {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            height: 52px;
            z-index: 60;
          }
          .gr-cal-desk {
            padding: 12px 12px 24px;
            overflow: visible;
          }
          .gr-cal-scroll {
            overflow-y: visible;
            padding-bottom: 12px;
          }
          .gr-head-right {
            width: 100%;
          }
          .gr-cal-insp {
            top: auto;
            left: 0;
            right: 0;
            bottom: 0;
            width: 100%;
            height: min(88svh, 760px);
            border-radius: var(--gr-r-panel) var(--gr-r-panel) 0 0;
            transform: translateY(105%);
          }
          .gr-cal-insp[data-mobile-open='true'] {
            transform: translateY(0);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .gr-cal-shell,
          .gr-cal-filter-pill,
          .gr-cal-spine-row,
          .gr-cal-backdrop,
          .gr-cal-insp {
            transition: none !important;
          }
        }
      `}</style>
    </main>
  )
}

function StatusChip({ status, isPlanned }: { status: string; isPlanned: boolean }) {
  if (isPlanned) {
    return (
      <span className="gr-chip" data-tone="wait">
        Planned draft
      </span>
    )
  }
  if (status === 'in-review') {
    return (
      <span className="gr-chip" data-tone="wait">
        In review
      </span>
    )
  }
  if (status === 'sent') {
    return (
      <span className="gr-chip" data-tone="ok">
        Published
      </span>
    )
  }
  if (status === 'scheduled') {
    return (
      <span className="gr-chip" data-tone="ok">
        Scheduled
      </span>
    )
  }
  if (status === 'error') {
    return (
      <span className="gr-chip" data-tone="stop">
        Error
      </span>
    )
  }
  return <span className="gr-chip" data-tone="ok">Live</span>
}
