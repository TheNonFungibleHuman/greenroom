'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Logo from '@/components/Logo'
import WorkspaceNav from '@/components/WorkspaceNav'
import Curtain from '@/components/Curtain'
import Tour from '@/components/Tour'
import { POST_TOUR_KEY, postTour, weekTour, weekTourKey } from '@/lib/tour'
import { toast } from '@yusufceng1z/ding-react'
import { readOwnerName } from '@/components/OwnerNameField'
import Countdown from '@/components/Countdown'
import Rail from '@/components/Rail'
import AgentThread, { type Msg, type Step } from '@/components/AgentThread'
import PlatformIcon from '@/components/PlatformIcon'
import Preflight, { type Draft } from '@/components/Preflight'
import Composer from '@/components/Composer'
import { applySchedule, nextSlot, readSchedule, zonedSlot, type DayRule } from '@/lib/schedule'

/** The profile edits, if any. Read at call time so a change lands on the next plan. */
function readBrief() {
  try {
    const raw = localStorage.getItem('gr-brief')
    return raw ? JSON.parse(raw) : undefined
  } catch {
    return undefined
  }
}
import ThemeSwitcher from '@/components/ThemeSwitcher'
import { platform } from '@/lib/platforms'
import { readBrand, saveBrand, mixOf } from '@/lib/client-store'
import type { Brand } from '@/lib/data'



const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

/**
 * A post scheduled for 9am on a channel should read 9am to everyone, so times are
 * formatted in the channel's own timezone rather than the viewer's. Formatting in
 * the browser's zone is how "09:00" turns into "13:00" for a manager abroad.
 */
function fmtTime(iso: string, tz: string | undefined) {
  try {
    return new Date(iso).toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: tz,
    })
  } catch {
    return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  }
}

export default function Week() {
  const router = useRouter()
  const [brand, setBrand] = useState<Brand | null>(null)
  /** True when the brand on screen came from the local cache because the server would not answer. */
  const [brandStale, setBrandStale] = useState(false)
  /**
   * Why the account could not be read, when it could not be read at all.
   *
   * A failed read used to leave `brand` null and the week waiting forever — a skeleton
   * that never resolves. When Buffer is rate limited or down there is nothing to wait
   * for, so the page says what happened and offers a retry.
   */
  const [brandFailed, setBrandFailed] = useState<{ message: string; retryAt?: number } | null>(null)
  const [offset, setOffsetState] = useState(0)

  // The week you are looking at belongs in the address, not in component state.
  // Without this, a reload — or any link back into /week — silently snapped to the
  // current week and lost your place. `w` is the offset in weeks from this one.
  //
  // The rail's "Week" link is just `/week`, so the address alone was not enough: moving
  // to Calendar and back threw you to the current week. The last week you looked at is
  // remembered locally and restored when the address does not name one.
  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get('w')
    if (fromUrl !== null) {
      const w = Number(fromUrl)
      if (Number.isFinite(w) && w >= 0) {
        setOffsetState(w)
        // Remember it here too. Arriving through a link used to skip the only place the
        // offset was stored, so the next plain "Week" click went back to the current week.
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
      /* storage may be blocked; the current week is a fine default */
    }
  }, [])

  const setOffset = useCallback((next: number | ((o: number) => number)) => {
    setOffsetState((prev) => {
      const value = typeof next === 'function' ? next(prev) : next
      try {
        localStorage.setItem('gr-week-offset', String(value))
      } catch {
        /* storage may be blocked; the week still works */
      }
      try {
        const url = new URL(window.location.href)
        if (value === 0) url.searchParams.delete('w')
        else url.searchParams.set('w', String(value))
        window.history.replaceState(null, '', url.toString())
      } catch {
        /* a blocked history API only costs the deep link */
      }
      return value
    })
  }, [])
  const [drafts, setDrafts] = useState<Draft[]>([])
  const [planning, setPlanning] = useState(false)
  /**
   * False until the brand and this week's saved copy have both landed.
   *
   * Without it the week renders its empty state first — every day "paused", no slots —
   * and then fills in. That flash reads as "my plan is gone" for the half second before
   * the data arrives, which is worse than a moment of skeleton.
   */
  const [weekReady, setWeekReady] = useState(false)
  const [preflight, setPreflight] = useState<Draft | null>(null)

  /**
   * Opening a post from somewhere else — the notification bell, today.
   *
   * This used to read `?post=` inside an effect that depended on `drafts`. Clicking a
   * notification while already on the week changed the URL and nothing else: the drafts
   * array had not changed, so the effect never re-ran and no post opened. The bell now
   * announces the post, the week remembers it, and it opens as soon as that week's drafts
   * are in — whether or not the page was already mounted. `?post=` is still read on a
   * fresh load, so the link remains usable.
   */
  const [pendingPost, setPendingPost] = useState<string | null>(null)
  /** True when this preflight was opened from a client note, so the note is brought forward. */
  const [noteFocus, setNoteFocus] = useState(false)
  /** The note that was clicked, so it can be shown before the notes poll catches up. */
  const [pendingNote, setPendingNote] = useState<{ text: string; author: string; at: string } | null>(null)

  useEffect(() => {
    try {
      const fromUrl = new URLSearchParams(window.location.search).get('post')
      if (fromUrl) setPendingPost(fromUrl)
    } catch {
      /* no search string is not a reason to fail */
    }

    const onOpen = (e: Event) => {
      const detail = (e as CustomEvent<{ id?: string; week?: number; note?: { text: string; author: string; at: string } }>).detail
      if (!detail?.id) return
      setPendingPost(detail.id)
      setPendingNote(detail.note ?? null)
      if (typeof detail.week === 'number') setOffset(detail.week)
    }
    window.addEventListener('gr:open-post', onOpen)
    return () => window.removeEventListener('gr:open-post', onOpen)
    // setOffset is stable (useCallback); this listener is installed once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /**
   * Open the post once its week's drafts are in.
   *
   * This has to be state, not a ref. As a ref, the bell could set it and nothing would
   * re-render — the URL changed, the post stayed closed, and the click looked broken.
   */
  useEffect(() => {
    if (!pendingPost) return
    const target = drafts.find((d) => d.id === pendingPost)
    if (!target) return
    setNoteFocus(true)
    setPreflight(target)
    setPendingPost(null)
    // Put the post in the address, after the offset effect has finished rewriting it.
    try {
      const u = new URL(window.location.href)
      u.searchParams.set('post', target.id)
      window.history.replaceState(null, '', u.toString())
    } catch {
      /* a blocked history API only costs the deep link */
    }
  }, [pendingPost, drafts])
  const [composing, setComposing] = useState<Date | null>(null)

  /**
   * The next slot, computed in the channel's timezone rather than the browser's.
   *
   * This used to be "tomorrow at nine" on the local clock, so opening the composer
   * at 09:00 in UTC+4 produced a post at 05:00 in London.
   */
  function defaultSlot(): Date {
    const first = brand?.channels[0]
    return nextSlot(first?.postingSchedule as DayRule[] | undefined, first?.timezone ?? 'UTC')
  }
  const [sent, setSent] = useState<Set<string>>(new Set())
  const [items, setItems] = useState<Record<string, string>>({})
  /**
   * Draft id → the Buffer post it became.
   *
   * Kept so a post deleted in Buffer can be noticed here. Without it the week has no way
   * to tell "cleared and scheduled" from "cleared and since deleted in Buffer", and it
   * happily re-promoted one, recreating a post the owner had just removed.
   */
  const [bufferPosts, setBufferPosts] = useState<Record<string, string>>({})
  /** Which row is asking to be deleted twice. */
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)
  const [shareLink, setShareLink] = useState<string | null>(null)
  const [shareId, setShareId] = useState<string | null>(null)
  /** A short confirmation at the edge of the screen. The agent panel is too far away
   *  to be the only place a copied link is confirmed. */
    /** The agent panel is a drawer: closed until there is something to say. */
  const [agentOpen, setAgentOpen] = useState(false)
  /** The rail collapses so the calendar and the week can use the width. */
  const [railOpen, setRailOpen] = useState(true)
  /** Notes the client left on this calendar, keyed by post id. */
  const [clientNotes, setClientNotes] = useState<Record<string, Array<{ id: string; authorName: string; text: string; createdAt: string }>>>({})
  /** Post ids this client has signed off, so the owner sees the answer, not the silence. */
  const [approved, setApproved] = useState<Set<string>>(new Set())
  const [chat, setChat] = useState('')
  const [thinking, setThinking] = useState(false)
  const [focusId, setFocusId] = useState<string | null>(null)
  const [thread, setThread] = useState<Msg[]>([
    {
      kind: 'agent',
      id: 'hello',
      text: 'This week is empty. I can fill it from your own schedule and your own voice — six slots, four channels.',
    },
  ])
  /** True once the stored conversation has been read, so the greeting is not saved over it. */
  const loaded = useRef(false)
  /** The review link for the week on screen, remembered between visits. */
  const [linkUrl, setLinkUrl] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    const cached = readBrand()

    // Render what we last read while the server answers, then let the server win.
    //
    // The cache is an optimisation, never the source of truth — it used to be consulted
    // *instead* of the server, so a demo brand survived a real sign-in. It is still only
    // a first paint: the fetch below overwrites it, and a different org clears the last
    // account's setup. The difference is that moving between screens no longer waits on
    // a round trip to show what it already had.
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
        // Carry the server's explanation through: "Buffer's API quota is used up" is
        // something a person can act on, and "something went wrong" is not. The deadline
        // rides along so the screen can count down instead of quoting a stale time.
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
          // A different account behind the same tab must not inherit the last one's
          // setup — the same rule the setup screens apply when the account changes.
          if (cached && (cached.mode !== fresh.mode || cached.orgId !== fresh.orgId)) {
            try {
              for (const k of ['gr-brief', 'gr-voice', 'gr-schedule', 'gr-pillars', 'gr-share-id', 'gr-promoted']) {
                localStorage.removeItem(k)
              }
              for (const k of Object.keys(localStorage)) {
                if (k.startsWith('gr-week-')) localStorage.removeItem(k)
              }
            } catch {
              /* storage may be blocked; the fresh brand still renders */
            }
          }
          saveBrand(fresh)
          setBrand(fresh)
          setBrandStale(false)
          // Keep the account marker in step with who is actually signed in. It was left
          // pointing at whichever account ran setup last, so a real sign-in still looked
          // like the demo account to every screen that reads it.
          try {
            localStorage.setItem('gr-account', `${fresh.accountType}:${fresh.orgName}`)
          } catch {
            /* storage may be blocked; the brand itself is correct */
          }
          return
        }
        // The request did not produce a brand. Showing what we last read beats a blank
        // screen, but it must say so rather than pretend it is current.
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

    // Reaching the week is what ends setup. The voice and pillars screens read this
    // to decide whether to wear step chrome or the workspace rail.
    try {
      localStorage.setItem('gr-onboarded', '1')
    } catch {
      /* storage may be blocked; they simply keep the setup chrome */
    }
  }, [router])

  /**
   * Each week is stored under its own key.
   *
   * One shared key meant moving to next week showed last week's plan, because the
   * drafts were restored from a store that had nothing to do with the week on
   * screen. A week you have not planned should look like a week you have not planned.
   */
  /**
   * The storage key carries the account.
   *
   * It was keyed on the week alone, so switching from a personal account to a client
   * account restored the other account's drafts — Meridian Travel's week was full of
   * posts written in Maya Chen's voice, with her handles on them.
   */
  const weekScope = (brand?.orgName ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'unscoped'

  /**
   * True once the server copy has been consulted. Saving is held back until then, so an
   * early write from this browser cannot overwrite a newer plan stored for the account.
   */
  const hydratedRef = useRef(false)
  /**
   * Which week the drafts currently in state belong to.
   *
   * The save effect fires on every offset change, and at that moment `drafts` may still
   * be the previous week's — or empty while the new week loads. Pushing then wrote the
   * wrong week's posts into this week's slot, and on the next load that empty copy looked
   * authoritative because its timestamp was newer. Nothing is written until the drafts in
   * state have been proved to belong to the key being written.
   */
  const loadedKey = useRef<string | null>(null)
  /**
   * Whether this week's server copy was actually read.
   *
   * Saving is blocked until it has been. A failed read used to leave the state empty and
   * still schedule a push, so a dropped `/api/week` request wrote an empty week over the
   * stored one — the plan vanished on the next load.
   */
  const serverReadOk = useRef(false)
  const latestWeek = useRef({
    drafts: [] as Draft[],
    sent: [] as string[],
    items: {} as Record<string, string>,
    bufferPosts: {} as Record<string, string>,
  })

  useEffect(() => {
    if (!brand) return
    let cancelled = false
    hydratedRef.current = false
    serverReadOk.current = false
    setWeekReady(false)
    const k = (name: string) => `${name}-${weekScope}-${offset}`

    // The local copy first: it is what the last visit on this browser left behind and
    // makes the page instant. The server copy is what travels between devices.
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

    // Paint what this browser already has instead of holding the week behind a round
    // trip. The server copy below still wins when it is newer; this only removes the wait
    // in the common case where they are the same.
    if (local.drafts.length || local.sent.length) setWeekReady(true)

    fetch(`/api/week?offset=${offset}`, { cache: 'no-store' })
      .then((r) => {
        // A refused read is not a read. Returning null here would have marked the week as
        // consulted and let an empty state be written over the stored copy.
        if (!r.ok) throw new Error('week read failed')
        return r.json()
      })
      .then((body: { week: { drafts?: unknown[]; sent?: string[]; items?: Record<string, string>; promoted?: string[]; bufferPosts?: Record<string, string>; savedAt?: string } | null } | null) => {
        if (cancelled) return
        serverReadOk.current = true
        const remote = body?.week
        if (remote?.savedAt && remote.savedAt > (local.savedAt || '')) {
          // The account has a more recent plan than this browser: it wins.
          setDrafts(Array.isArray(remote.drafts) ? (remote.drafts as Draft[]) : [])
          setSent(new Set(Array.isArray(remote.sent) ? remote.sent : []))
          setItems(remote.items && typeof remote.items === 'object' ? remote.items : {})
          // Promotion is recorded on the account, not in this browser. A fresh browser
          // used to start with an empty guard and schedule every approved post again.
          if (Array.isArray(remote.promoted)) {
            promotedRef.current = new Set(remote.promoted)
          }
          setBufferPosts(remote.bufferPosts && typeof remote.bufferPosts === 'object' ? remote.bufferPosts : {})
          try {
            localStorage.setItem(k('gr-week-saved'), remote.savedAt)
          } catch {
            /* storage may be blocked */
          }
          return
        }
        // This browser is the newer copy (or the account has none yet), so hand it up.
        if (local.drafts.length) pushWeek(local)
      })
      .catch(() => {
        /* offline, or no store attached: the local copy still runs the week */
      })
      .finally(() => {
        hydratedRef.current = true
        loadedKey.current = `${weekScope}-${offset}`
        if (!cancelled) setWeekReady(true)
      })

    return () => {
      cancelled = true
    }
    // pushWeek is stable enough for this use; it only reads its argument.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offset, brand, weekScope])

  /** Write the week to the account's own copy. Failures are silent by design. */
  function pushWeek(week: { drafts: Draft[]; sent: string[]; items: Record<string, string>; bufferPosts?: Record<string, string> }) {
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
      /* the local copy is still correct */
    })
  }

  // Persist after the state is declared, so cleared state and content item ids are
  // written with the drafts rather than being lost on the next visit.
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
      /* storage can be full or blocked; the week still works */
    }

    // Held back until the server copy has been read, and until the drafts in state are
    // known to belong to this week — otherwise a week change writes the wrong posts here.
    if (!hydratedRef.current) return
    if (loadedKey.current !== `${weekScope}-${offset}`) return
    if (!serverReadOk.current) return
    const timer = window.setTimeout(() => {
      pushWeek({ drafts: latestWeek.current.drafts, sent: latestWeek.current.sent, items: latestWeek.current.items, bufferPosts: latestWeek.current.bufferPosts })
    }, 1200)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drafts, sent, items, bufferPosts, offset, brand, weekScope])

  // The account knows its own review link, so a browser that has never pressed Share
  // still watches for client notes. It used to depend on a remembered id.
  useEffect(() => {
    if (shareId || !brand?.shareId) return
    setShareId(brand.shareId)
  }, [brand, shareId])

  // A client's note has to reach the person who has to act on it. Once a calendar
  // has been shared, this watches it and surfaces what came back.
  useEffect(() => {
    let id = shareId
    if (!id) {
      try {
        id = localStorage.getItem('gr-share-id')
      } catch {
        id = null
      }
    }
    if (!id) return
    if (!shareId) setShareId(id)

    let cancelled = false

    // Approvals are already in Greenroom's own store — the client's click writes them —
    // so the badge reads them through the cheap endpoint every ten seconds. Nothing here
    // touches Buffer, which is what makes it instant and free.
    const pullApprovals = async () => {
      try {
        const res = await fetch(`/api/review/${id}?light=1`, { cache: 'no-store' })
        if (!res.ok) return
        const body = await res.json()
        if (!cancelled && Array.isArray(body?.approved)) setApproved(new Set(body.approved))
      } catch {
        /* a missed poll is not worth a message */
      }
    }

    // Client notes still come from Buffer's threads, so they are read less often.
    const pullNotes = async () => {
      try {
        const res = await fetch(`/api/review/${id}`, { cache: 'no-store' })
        if (!res.ok) return
        const body = await res.json()
        if (!cancelled && body?.threads) setClientNotes(body.threads)
        if (!cancelled && Array.isArray(body?.approved)) setApproved(new Set(body.approved))
      } catch {
        /* a missed poll is not worth a message */
      }
    }

    pullApprovals()
    pullNotes()
    const fast = window.setInterval(pullApprovals, 5_000)
    // Notes come from a cached read, so this is cheap: a note left on the link shows up
    // on the week within half a minute instead of two.
    const slow = window.setInterval(pullNotes, 30_000)
    return () => {
      cancelled = true
      window.clearInterval(fast)
      window.clearInterval(slow)
    }
  }, [shareId])

  /**
   * When the client approves, the owner's own session does the promoting.
   *
   * The client has no Buffer account, so `/api/review` can record an approval but can
   * never act on it. This is the other half of the loop: the week sees the approval,
   * promotes the draft with the owner's credentials, and the post lands in their real
   * Buffer schedule. Once per post — `gr-promoted` remembers what has been done.
   */
  const promotingRef = useRef(false)
  const promotedRef = useRef<Set<string>>(new Set())
  useEffect(() => {
    try {
      const raw = localStorage.getItem('gr-promoted')
      if (raw) promotedRef.current = new Set(JSON.parse(raw) as string[])
    } catch {
      /* storage may be blocked; the guard simply starts empty */
    }
  }, [])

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

        // Keep the Buffer post id each draft became. It is how a post deleted in Buffer
        // is noticed later, instead of being recreated on the next sign-in.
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

        for (const r of rows) promotedRef.current.add(r.draftId)
        try {
          localStorage.setItem('gr-promoted', JSON.stringify([...promotedRef.current]))
        } catch {
          /* the next poll will try again */
        }
        setThread((t) => [
          ...t,
          {
            kind: 'agent' as const,
            id: `promote-${Date.now()}`,
            text:
              brand?.mode === 'real'
                ? `Your client approved ${rows.length === 1 ? 'a post' : `${rows.length} posts`} — scheduled in Buffer.`
                : `Your client approved ${rows.length === 1 ? 'a post' : `${rows.length} posts`}.`,
          },
        ])
      } catch {
        /* a failed promotion is retried on the next poll */
      } finally {
        promotingRef.current = false
      }
    })()
  }, [approved, items, drafts, brand])

  /**
   * The two tours.
   *
   * They are watched, never operated: the overlay swallows every click on the page, so
   * the only controls are the card's own Next, Back and Skip. Both open once — the week
   * one when the week is actually on screen, the post one the first time a post is
   * opened — and both are replayable from Account.
   */
  const [tourOpen, setTourOpen] = useState(false)
  const [postTourOpen, setPostTourOpen] = useState(false)

  // Step 2 describes the agent, so it opens the agent. A tour that talks about a closed
  // panel teaches nothing. Opening is not generating: nothing runs until the person asks.
  const weekTourSteps = useMemo(
    () =>
      weekTour(brand?.accountType ?? 'personal').map((s) =>
        s.id === 'plan' ? { ...s, onEnter: () => setAgentOpen(true) } : s,
      ),
    [brand],
  )

  useEffect(() => {
    if (!weekReady || !brand || tourOpen) return
    try {
      if (localStorage.getItem(weekTourKey(brand.accountType)) === '1') return
    } catch {
      /* storage blocked: showing it beats skipping it silently */
    }
    setTourOpen(true)
  }, [weekReady, brand, tourOpen])

  function closeTour() {
    setTourOpen(false)
    try {
      if (brand) localStorage.setItem(weekTourKey(brand.accountType), '1')
    } catch {
      /* storage may be blocked; the tour simply returns next time */
    }
  }

  useEffect(() => {
    if (!preflight || !brand) return
    try {
      if (localStorage.getItem(POST_TOUR_KEY) === '1') return
    } catch {
      /* storage blocked */
    }
    setPostTourOpen(true)
  }, [preflight, brand])

  function closePostTour() {
    setPostTourOpen(false)
    try {
      localStorage.setItem(POST_TOUR_KEY, '1')
    } catch {
      /* storage may be blocked */
    }
  }

  const weekLabel = useMemo(() => {
    const d = new Date()
    const dow = (d.getDay() + 6) % 7
    d.setDate(d.getDate() - dow + offset * 7)
    const end = new Date(d)
    end.setDate(end.getDate() + 6)
    return `${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })} – ${end.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}`
  }, [offset])

  const byDay = useMemo(() => {
    const buckets: Draft[][] = [[], [], [], [], [], [], []]
    drafts.forEach((d) => {
      // Cleared posts leave the week and appear in their own list below it, so the
      // week only ever shows what still needs a decision.
      if (sent.has(d.id)) return
      const dt = new Date(d.dueAt)
      const idx = (dt.getDay() + 6) % 7
      buckets[idx].push(d)
    })
    buckets.forEach((b) => b.sort((a, c) => a.dueAt.localeCompare(c.dueAt)))
    return buckets
  }, [drafts, sent])

  /**
   * Cleared means the client approved it — not "I sent it somewhere".
   *
   * Those were the same set for a while, so the section headed "Cleared" filled up with
   * posts still sitting in review as Buffer drafts. Two different states deserve two
   * different words and two different sections.
   */
  const cleared = useMemo(
    () =>
      drafts
        .filter((d) => approved.has(d.id))
        .sort((a, c) => a.dueAt.localeCompare(c.dueAt)),
    [drafts, approved],
  )

  /** Sent to Buffer, waiting on the client. Still a draft; still deletable. */
  const inReview = useMemo(
    () =>
      drafts
        .filter((d) => sent.has(d.id) && !approved.has(d.id))
        .sort((a, c) => a.dueAt.localeCompare(c.dueAt)),
    [drafts, sent, approved],
  )

  /**
   * Cleared posts whose Buffer post is no longer in the account.
   *
   * The brand read already lists the account's posts, so this costs nothing extra. It is
   * bounded by the oldest post in that read: a cleared post from before the window cannot
   * be checked, so it is never called removed on a guess.
   */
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

  /**
   * The week's open slots, as the schedule defines them.
   *
   * An empty week should look like the work that is waiting, not like a blank page
   * with one button on it: every slot the schedule would fill, per day, ready to be
   * written into or filled by the agent.
   */
  /** Every slot the schedule opens in a given week, per day index. */
  const slotsAt = useCallback((off: number) => {
    const out: Array<Array<{ channelId: string; service: string; time: string }>> = [
      [],
      [],
      [],
      [],
      [],
      [],
      [],
    ]
    if (!brand) return out
    const chans = applySchedule(brand.channels, readSchedule())
    const now = Date.now()
    const todayIdx = (new Date().getDay() + 6) % 7

    for (const c of chans) {
      for (const rule of (c.postingSchedule ?? []) as DayRule[]) {
        if (rule.paused) continue
        const idx = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].indexOf(rule.day)
        if (idx < 0) continue
        for (const t of rule.times) {
          const [h, m] = t.split(':').map(Number)
          // A slot that has already gone is not a slot you can write into, so the
          // list only offers times still ahead of now.
          const at = zonedSlot(c.timezone ?? 'UTC', off * 7 + idx - todayIdx, h ?? 9, m ?? 0)
          if (at.getTime() <= now) continue
          out[idx].push({ channelId: c.id, service: c.service, time: t })
        }
      }
    }
    for (const d of out) d.sort((a, b) => a.time.localeCompare(b.time))
    return out
  }, [brand])

  const emptySlots = useMemo(() => slotsAt(offset), [slotsAt, offset])

  /**
   * Open on a week you can actually write into.
   *
   * Opening on the current week is only right when the current week still has slots
   * ahead of it. On a Sunday, or on any week whose days are all paused, that lands on a
   * dead calendar that says "every slot has already passed" — which reads like the
   * product is broken rather than like the week is over. Jump forward to the first week
   * with work in it instead, once, and only when nobody asked for a specific week.
   */
  const autoJumped = useRef(false)
  useEffect(() => {
    if (!brand || autoJumped.current) return
    autoJumped.current = true

    const asked = Number(new URLSearchParams(window.location.search).get('w') ?? '0')
    if (Number.isFinite(asked) && asked > 0) return

    // A week with a plan on it stays where it is, even if its slots have passed.
    try {
      const saved = localStorage.getItem(`gr-week-drafts-${weekScope}-0`)
      if (saved && (JSON.parse(saved) as Draft[]).length) return
    } catch {
      /* unreadable storage is not a reason to move them */
    }

    if (slotsAt(0).some((d) => d.length > 0)) return
    for (let off = 1; off <= 8; off++) {
      if (slotsAt(off).some((d) => d.length > 0)) {
        setOffset(off)
        return
      }
    }
  }, [brand, slotsAt, setOffset, weekScope])

  /** The date for a day index in the week on screen. */
  function dayDate(i: number): Date {
    const d = new Date()
    const dow = (d.getDay() + 6) % 7
    d.setDate(d.getDate() - dow + offset * 7 + i)
    return d
  }

  /** Patch a message already in the thread, so a step can move from running to done. */
  const updateMsg = useCallback((id: string, patch: Partial<{ steps: Step[]; text: string }>) => {
    setThread((t) => t.map((m) => (m.id === id ? ({ ...m, ...patch } as Msg) : m)))
  }, [])
  const plan = useCallback(
    async (mixOverride?: Array<{ pillar: string; pct: number }>) => {
      if (!brand) return
      setPlanning(true)
      setAgentOpen(true)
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
            // Edits made on the profile and settings screens travel with the
            // request, so the plan is written against what the person set up.
            brief: readBrief(),
            schedule: readSchedule(),
          }),
        })
        if (res.status === 401) return router.replace('/api/auth/refresh?next=/week')
        const body = await res.json()
        if (!res.ok) throw new Error(body?.message ?? 'Could not plan this week.')
        const got: Draft[] = body.drafts ?? []
        setDrafts(got)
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
            text: got.length
              ? brand?.accountType === 'client'
                ? `Planned ${got.length} posts. Open one to check it, add an image, or send it to review.`
                : `Planned ${got.length} posts. Open one to check it, add an image, or schedule it.`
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
        setThread((t) => [
          ...t,
          { kind: 'agent', id: `err-${Date.now()}`, text: (e as Error).message },
        ])
      } finally {
        setPlanning(false)
      }
    },
    [brand, offset, router],
  )

  /**
   * A week is its own conversation.
   *
   * The thread used to survive a week change, so the agent's plan for the week you
   * just left sat in the panel while the calendar showed a different week. Switching
   * starts a new chat, and the header button goes back to "Plan with AI".
   */
  useEffect(() => {
    let cancelled = false
    loaded.current = false

    const greeting = (link?: string) => {
      const base =
        offset === 0
          ? 'This week is empty. I can fill it from your own schedule and your own voice — six slots, four channels.'
          : 'Nothing planned for this week yet. Say the word and I will fill it from your schedule.'
      return link
        ? `${base}\n\nThis week’s review link is ${link} — one link per week. It never expires, and it updates as you send.`
        : base
    }

    let remembered: string | null = null
    try {
      const map = JSON.parse(localStorage.getItem('gr-share-links') || '{}') as Record<string, string>
      remembered = map[String(offset)] ?? null
    } catch {
      /* a blocked store only costs the reminder */
    }
    setLinkUrl(remembered)
    setThread([{ kind: 'agent', id: `hello-${offset}`, at: Date.now(), text: greeting(remembered ?? undefined) }])
    setAgentOpen(false)

    // The conversation is kept per week, so coming back does not start it again.
    ;(async () => {
      try {
        const res = await fetch(`/api/thread?offset=${offset}`, { cache: 'no-store' })
        const body = await res.json()
        if (!cancelled && Array.isArray(body?.messages) && body.messages.length > 0) {
          setThread(body.messages as Msg[])
        }
      } catch {
        /* the greeting stands in for a missing thread */
      } finally {
        if (!cancelled) loaded.current = true
      }
    })()

    return () => {
      cancelled = true
    }
  }, [offset])

  // Save the conversation as it grows. Debounced, because a planning run appends steps
  // several times a second and each save is a store write.
  useEffect(() => {
    if (!loaded.current || thread.length === 0) return
    const timer = window.setTimeout(() => {
      fetch('/api/thread', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ offset, messages: thread }),
      }).catch(() => {
        /* a lost save costs the history, not the work */
      })
    }, 1200)
    return () => window.clearTimeout(timer)
  }, [thread, offset])
  // Arriving here is not a request to write. The week opens as the work waiting to be
  // done — its real slots, each one writable — and the agent only starts if you ask
  // it to. Auto-planning on arrival took that choice away.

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
    setPreflight(null)
    if (!brand) return
    const label = `“${d.text.slice(0, 38)}…”`
    const say = (text: string) =>
      setThread((t) => [...t, { kind: 'agent' as const, id: `m-${Date.now()}-${Math.random()}`, text }])

    // Clear it the moment they click. Waiting for Buffer's round trip made the button
    // look dead for a second, and a second is long enough to click it twice.
    const alreadySent = sent.has(d.id)
    if (alreadySent) {
      // Sending the same draft twice made a second Buffer draft out of one post.
      flash('Already sent — your client can see this one.')
      return
    }
    setSent((s) => new Set(s).add(d.id))

    say(`Sending ${label} to Buffer.`)
    // The drawer is closed by default, so a message only it receives is a click that
    // appears to do nothing. Say it where the button is.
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
      if (draftRes.status === 401) return router.replace('/api/auth/refresh?next=/week')
      const draftBody = await draftRes.json()
      const item = draftBody.results?.[0]
      if (!item || item.message) {
        // Say why, and when it will work — "Buffer rejected the draft" is not a reason.
        const reason = item?.message ?? 'Buffer rejected the draft.'
        const wait = item?.retryAt
          ? ` Try again in about ${Math.max(1, Math.round((item.retryAt - Date.now()) / 60000))} minutes.`
          : ''
        throw new Error(reason + wait)
      }

      if (brand.accountType === 'client') {
        setItems((m) => ({ ...m, [d.id]: item.contentItemId }))
        setSent((s) => new Set(s).add(d.id))
        say(
          `${label} is in Buffer as a draft. Nothing can publish until your client approves it.`,
        )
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

      setSent((s) => new Set(s).add(d.id))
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
      // Put it back if it never made it, so the week keeps telling the truth.
      if (!alreadySent) {
        setSent((s) => {
          const next = new Set(s)
          next.delete(d.id)
          return next
        })
      }
      say(`That did not go through: ${(e as Error).message}`)
      flash('That did not go through — open the agent panel for the reason.', 5000, 'error')
    }
  }

  /**
   * Send the whole week at once.
   *
   * Opening six posts and sending each one is the client workflow — every post needs its
   * own look before someone else approves it. A personal account has already decided; it
   * reads the week and wants it in the schedule. Same writes, one action.
   */
  const [schedulingWeek, setSchedulingWeek] = useState(false)
  async function scheduleWeek() {
    if (!brand || schedulingWeek) return
    const todo = drafts.filter((d) => !sent.has(d.id))
    if (todo.length === 0) return

    const say = (text: string) =>
      setThread((t) => [...t, { kind: 'agent' as const, id: `sw-${Date.now()}-${Math.random()}`, text }])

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
          return router.replace('/api/auth/refresh?next=/week')
        }
        const draftBody = await draftRes.json()
        const item = draftBody.results?.[0]
        if (!item?.contentItemId) {
          failed.push(d.text.slice(0, 24))
          // A throttle refuses every remaining post the same way, so stop and say why
          // instead of walking the rest of the week into the same wall.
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
        if (!promoteBody.results?.[0]?.scheduled) {
          failed.push(d.text.slice(0, 24))
          continue
        }

        done += 1
        setSent((s) => new Set(s).add(d.id))
        setItems((m) => ({ ...m, [d.id]: item.contentItemId }))
      } catch {
        failed.push(d.text.slice(0, 24))
      }
    }

    setSchedulingWeek(false)
    say(
      failed.length === 0
        ? `${done} scheduled. They are in your Buffer schedule — nothing else to do.`
        : `${done} scheduled, ${failed.length} did not go through. Open one to try again.`,
    )
  }

  /**
   * One toast, from Ding.
   *
   * The app had three hand-rolled bars in three shapes. This keeps the call sites the
   * same shape — `flash(message, ms)` — while the motion, the stacking and the
   * accessibility live in one place.
   */
  const flash = useCallback((message: string, ms = 3200, kind: 'info' | 'success' | 'error' = 'info') => {
    if (kind === 'success') toast.success(message, { duration: ms })
    else if (kind === 'error') toast.error(message, { duration: ms })
    else toast.info(message, { duration: ms })
  }, [])

  /**
   * Keep an existing review link current.
   *
   * The link's id is derived from the organisation and the week, so re-saving it updates
   * the same address rather than minting a second one. Without this, a link created
   * before a post was sent kept whatever it was minted with — including drafts that were
   * never meant to leave the room. Now the link follows the week: as posts are sent, the
   * client's copy gains them, and unsent work never appears at all.
   */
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
        /* the link keeps its last good copy */
      })
    }, 1500)
    return () => window.clearTimeout(timer)
  }, [shareId, drafts, items, offset, brand])

  /**
   * Take a post back.
   *
   * It leaves the week immediately, because a draft you cannot withdraw is a draft you
   * are stuck with. The Buffer copy is deleted on a best-effort basis and the result is
   * reported honestly — the two can disagree, and saying so beats a silent half-delete.
   */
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
    flash('Removed from your week.')

    if (!brand || brand.mode !== 'real' || !contentItemId) return
    try {
      const res = await fetch('/api/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', items: [{ contentItemId }] }),
      })
      const body = (await res.json().catch(() => null)) as
        | { deleted?: Array<{ ok: boolean }> }
        | null
      if (body?.deleted?.[0]?.ok) flash('Deleted here and in Buffer.', 4000, 'success')
      else flash('Removed here. Buffer kept its draft — delete it there if you need to.', 5000, 'error')
    } catch {
      flash('Removed here. Buffer may still hold the draft.', 5000, 'error')
    }
  }

  async function share() {
    if (!brand) return
    const say = (text: string) =>
      setThread((t) => [...t, { kind: 'agent' as const, id: `s-${Date.now()}-${Math.random()}`, text }])

    // The client gets the calendar, but only the posts that have actually been sent to
    // review. Unsent drafts are rough work — an unfinished line, a placeholder subject —
    // and showing them turns the review into a workshop. A post earns its place on the
    // client's link by being sent.
    const posts = drafts
      .filter((d) => items[d.id])
      .map((d) => ({ ...d, contentItemId: items[d.id] }))

    if (posts.length === 0) {
      // The agent drawer is closed by default, so a message only it receives is a
      // click that appears to do nothing. Say it where the button is.
      const anyDrafts = drafts.length > 0
      flash(
        anyDrafts
          ? 'Send a post to review first — the link only carries posts you have sent.'
          : 'Nothing to share yet — plan or write a post first.',
      )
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
      // One link per week, remembered so the agent can quote it on a later visit.
      try {
        const map = JSON.parse(localStorage.getItem('gr-share-links') || '{}') as Record<string, string>
        map[String(offset)] = url
        localStorage.setItem('gr-share-links', JSON.stringify(map))
      } catch {
        /* a blocked store only costs the reminder */
      }
      // Remember which calendar this is, so the week can watch it for client notes.
      if (body.token) {
        try {
          localStorage.setItem('gr-share-id', body.token)
        } catch {
          /* storage can be blocked; the week still works */
        }
        setShareId(body.token)
      }
      try {
        await navigator.clipboard.writeText(url)
        flash('Link copied to your clipboard')
        say(`Link copied. ${posts.length} ${posts.length === 1 ? 'post' : 'posts'} on it. Your client approves in the browser — no Buffer account, and they never see how the drafts were made. This is the link for this week: it never expires, and sending more posts updates the same address.`)
      } catch {
        flash('Link ready — copy it from the agent panel')
        // The panel is a closed drawer; opening it is the difference between "the link
        // is over there" and the link actually being reachable.
        setAgentOpen(true)
        say(`Link ready below. ${posts.length} on it.`)
      }
    } catch (e) {
      flash((e as Error).message)
      say((e as Error).message)
    }
  }

  async function ask() {
    const text = chat.trim()
    if (!text || !brand) return
    setChat('')
    setThread((t) => [...t, { kind: 'user' as const, id: `u-${Date.now()}`, text }])
    setThinking(true)
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          focusId,
          // So it can answer "where is the link?" with this week's address rather than
          // inventing one. One per week, permanent, updated as posts are sent.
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
        { kind: 'agent' as const, id: `a-${Date.now()}`, text: body.reply ?? 'I did not catch that.' },
      ])
      if (body.text && body.draftId) {
        setDrafts((ds) =>
          ds.map((d) => (d.id === body.draftId ? { ...d, text: body.text, chars: body.text.length } : d)),
        )
      }
    } catch {
      setThread((t) => [
        ...t,
        { kind: 'agent' as const, id: `e-${Date.now()}`, text: 'That did not go through. Try again.' },
      ])
    } finally {
      setThinking(false)
    }
  }

  const atLimit: Record<string, boolean> = {}
  // The duplicate check must not compare a draft against itself, which would block
  // every post the moment it opened.
  const queued = drafts
    .filter((d) => d.id !== preflight?.id)
    .map((d) => ({ channelId: d.channelId, text: d.text }))

  return (
    <main
      data-notes={Object.keys(clientNotes).length}
      style={{
        height: '100svh',
        display: 'grid',
        gridTemplateColumns: `${railOpen ? 236 : 64}px minmax(0, 1fr) ${agentOpen ? 400 : 0}px`,
        transition: 'grid-template-columns 320ms cubic-bezier(.4,0,.2,1)',
        overflow: 'hidden',
      }}
    >
      <Curtain />

      {/* rail */}
      <Rail brand={brand} collapsed={!railOpen} onToggle={() => setRailOpen((o) => !o)} />

      {brand && <Tour steps={weekTourSteps} open={tourOpen} onClose={closeTour} />}
      {brand && <Tour steps={postTour(brand.accountType)} open={postTourOpen} onClose={closePostTour} />}

      {/* week */}
      <section style={{ padding: '26px 30px', display: 'flex', flexDirection: 'column', gap: 16, overflow: 'hidden' }}>
        <header style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
          <div>
            <h1 style={{ fontSize: 27, fontWeight: 600, letterSpacing: '-0.035em', lineHeight: 1.1 }}>
              Week of {weekLabel}
            </h1>
            <p style={{ fontSize: 13, color: 'var(--ink-muted)', marginTop: 6 }}>
              {drafts.length === 0
                ? 'Nothing planned yet.'
                : inReview.length > 0 || cleared.length > 0
                  ? `${drafts.length - sent.size} planned · ${inReview.length} in review · ${cleared.length} cleared`
                  : `${drafts.length} planned`}
            </p>
            {brandStale && (
              <p
                style={{
                  fontSize: 12,
                  color: 'var(--lamp-wait, var(--ink-subtle))',
                  marginTop: 6,
                  maxWidth: '56ch',
                  lineHeight: 1.5,
                }}
              >
                Showing what was last read — Greenroom could not reach your Buffer account just now.
                Reload to try again.
              </p>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button className="btn-ghost" style={navBtn} onClick={() => setOffset((o) => Math.max(0, o - 1))} aria-label="Previous week">
              ‹
            </button>
            <button className="btn-ghost" style={navBtn} onClick={() => setOffset((o) => o + 1)} aria-label="Next week">
              ›
            </button>
            {/* One button for the agent, and its label is the week's state: a week with
                nothing in it is asking to be planned, and a week with posts is asking to
                be changed. Having "Plan this week", "Plan with AI" and "Agent" on screen
                at once made three names for two actions. */}
            {drafts.length === 0 && thread.length <= 1 ? (
              <button
                className="btn"
                data-tour="plan"
                onClick={() => {
                  setAgentOpen(true)
                  plan()
                }}
                disabled={planning}
                style={{ opacity: planning ? 0.6 : 1 }}
              >
                {planning ? 'Planning…' : 'Plan with AI'}
              </button>
            ) : (
              <button
                className="btn-ghost"
                data-tour="plan"
                onClick={() => setAgentOpen((o) => !o)}
                aria-expanded={agentOpen}
                aria-controls="agent-panel"
                title={agentOpen ? 'Hide the agent' : 'Ask the agent for a change'}
                style={{ padding: '8px 12px' }}
              >
                Agent
              </button>
            )}
            {/* A planned week should read as a plan. The free-slot list is only the empty
                state; once there are posts the way to add another is one button. */}
            {drafts.length > 0 && (
              <button
                className="btn-ghost"
                data-tour="write-header"
                onClick={() => setComposing(defaultSlot())}
                title="Write a post into the next open slot"
                style={{ padding: '8px 12px' }}
              >
                Write one
              </button>
            )}
            {brand && brand.accountType !== 'client' && drafts.some((d) => !sent.has(d.id)) && (
              <button
                className="btn"
                onClick={scheduleWeek}
                disabled={schedulingWeek}
                title="Put every post in this week into your Buffer schedule"
                style={{ padding: '8px 12px', opacity: schedulingWeek ? 0.6 : 1 }}
              >
                {schedulingWeek ? 'Scheduling…' : 'Schedule the week'}
              </button>
            )}
            {brand?.accountType === 'client' && (
              <button className="btn-ghost" data-tour="share" onClick={share} title={Object.keys(items).length === 0 ? 'Send a post to review first — the link carries what is already a draft in Buffer.' : 'One link per week. It never expires, and it updates as you send.'}>
                Share with client
              </button>
            )}
          </div>
        </header>

        <div style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {brandFailed && !brand && (
            <div
              role="alert"
              style={{
                border: '1px solid var(--line)',
                borderRadius: 12,
                padding: '16px 18px',
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                maxWidth: 560,
              }}
            >
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 600 }}>
                  {brandFailed.retryAt ? 'Buffer is busy' : 'Could not reach your account'}
                </div>
                <p style={{ margin: '4px 0 0', fontSize: 12.5, color: 'var(--ink-subtle)', lineHeight: 1.5 }}>
                  {brandFailed.retryAt ? (
                    <Countdown retryAt={brandFailed.retryAt} />
                  ) : (
                    brandFailed.message
                  )}{' '}
                  Your plan is safe — this is the read, not the work.
                </p>
              </div>
              <button className="btn-ghost" onClick={() => window.location.reload()} style={{ padding: '8px 12px' }}>
                Try again
              </button>
            </div>
          )}

          {!brandFailed && (!weekReady || (planning && drafts.length === 0)) && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }} aria-hidden>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  style={{
                    height: 62,
                    borderRadius: 12,
                    background: 'var(--surface)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '0 15px',
                  }}
                >
                  <span className="skeleton" style={{ width: 9, height: 9, borderRadius: '50%', flex: '0 0 auto' }} />
                  <span className="skeleton" style={{ flex: 1, height: 12, maxWidth: `${72 - i * 7}%` }} />
                  <span className="skeleton" style={{ width: 58, height: 18, borderRadius: 100, flex: '0 0 auto' }} />
                </div>
              ))}
            </div>
          )}

          {weekReady && !planning && drafts.length === 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {drafts.length === 0 && (
                <>
                  <div style={{ fontSize: 15, fontWeight: 600 }}>Nothing planned this week</div>

                  {emptySlots.some((s) => s.length > 0) ? (
                    <p style={{ fontSize: 12.5, color: 'var(--ink-subtle)', lineHeight: 1.55, maxWidth: '54ch' }}>
                      These are the slots your schedule opens. Write into any of them, or pick Plan with AI
                      and let Greenroom fill the week.
                    </p>
                  ) : (
                    <>
                      {/* Late in the week there is nothing left to write into. Saying so
                          beats an empty grid that looks broken — and the way out is one
                          click, not hunting for the arrow. */}
                      <p style={{ fontSize: 12.5, color: 'var(--ink-subtle)', lineHeight: 1.55, maxWidth: '54ch' }}>
                        Every slot in this week has already passed. The next one is empty and waiting.
                      </p>
                      <button
                        className="btn-ghost"
                        onClick={() => setOffset((o) => o + 1)}
                        style={{ alignSelf: 'flex-start', fontSize: 12.5, padding: '7px 14px' }}
                      >
                        Plan next week
                      </button>
                    </>
                  )}
                </>
              )}

              {emptySlots.map((slots, i) => (
                <div key={i} style={{ display: 'grid', gridTemplateColumns: '64px minmax(0, 1fr)', gap: 14 }}>
                  <div style={{ fontSize: 11.5, color: 'var(--ink-subtle)', paddingTop: 10, fontWeight: 500, lineHeight: 1.3 }}>
                    <b style={{ display: 'block', fontSize: 14, color: 'var(--ink)', fontWeight: 600 }}>{DAYS[i]}</b>
                    {dayDate(i).getDate()}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {slots.length === 0 && (
                      <div style={{ fontSize: 12, color: 'var(--ink-subtle)', padding: '9px 2px' }}>
                        Paused — nothing planned here
                      </div>
                    )}
                    {slots.map((s, k) => (
                      <button
                        key={`${s.channelId}-${s.time}-${k}`}
                        onClick={() => {
                          const ch = brand?.channels.find((c) => c.id === s.channelId)
                          const [h, m] = s.time.split(':').map(Number)
                          setPreflight(null); setComposing(zonedSlot(ch?.timezone ?? 'UTC', offset * 7 + i - ((new Date().getDay() + 6) % 7), h, m))
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          background: 'transparent',
                          border: '1px dashed var(--line)',
                          borderRadius: 10,
                          padding: '10px 14px',
                          color: 'var(--ink-muted)',
                          fontSize: 13,
                          textAlign: 'left',
                        }}
                      >
                        <PlatformIcon service={s.service} size={13} />
                        <span style={{ fontWeight: 500 }}>+ New</span>
                        <span style={{ marginLeft: 'auto', fontSize: 11.5, color: 'var(--ink-subtle)', fontVariantNumeric: 'tabular-nums' }}>
                          {s.time}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {byDay.map((dayDrafts, i) =>
            dayDrafts.length === 0 ? null : (
              <div key={i} style={{ display: 'grid', gridTemplateColumns: '64px minmax(0, 1fr)', gap: 14 }}>
                <div style={{ fontSize: 11.5, color: 'var(--ink-subtle)', paddingTop: 14, fontWeight: 500, lineHeight: 1.3 }}>
                  <b style={{ display: 'block', fontSize: 14, color: 'var(--ink)', fontWeight: 600 }}>{DAYS[i]}</b>
                  <span style={{ display: 'block', marginBottom: 6 }}>{new Date(dayDrafts[0].dueAt).getDate()}</span>
                  <button
                    data-tour="add"
                    onClick={() => {
                      const ch = brand?.channels.find((c) => c.id === dayDrafts[0].channelId)
                      // 09:00 on that day, in the channel's own timezone.
                      const base = new Date(dayDrafts[0].dueAt)
                      const days = Math.max(
                        0,
                        Math.round((base.getTime() - Date.now()) / 86_400_000),
                      )
                      setPreflight(null); setComposing(zonedSlot(ch?.timezone ?? 'UTC', days, 9))
                    }}
                    aria-label={`Add a post on ${DAYS[i]}`}
                    style={{
                      background: 'none',
                      border: '1px solid var(--line)',
                      borderRadius: 6,
                      color: 'var(--ink-subtle)',
                      fontSize: 13,
                      lineHeight: 1,
                      padding: '3px 7px',
                    }}
                  >
                    +
                  </button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                  {dayDrafts.map((d) => {
                    const over = d.chars > d.limit
                    return (
                      <div key={d.id} className="post-row-wrap">
                      <button
                        data-draft-id={d.id}
                        className="post-row rise-in" data-tour="row"
                        onClick={() => {
                          setComposing(null)
                          setPreflight(d)
                          setFocusId(d.id)
                        }}
                        style={
                          {
                            textAlign: 'left',
                            background: 'var(--surface)',
                            border: 0,
                            borderRadius: 12,
                            padding: '12px 15px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 11,
                            color: 'var(--ink)',
                            // Stagger: each draft lands 45ms after the one above it.
                            '--i': drafts.findIndex((x) => x.id === d.id),
                          } as React.CSSProperties
                        }
                      >
                        <span
                          className={`lamp ${over ? 'lamp-stop' : approved.has(d.id) ? 'lamp-ok lamp-flash' : sent.has(d.id) ? 'lamp-wait' : 'lamp-wait'}`}
                        />
                        <PlatformIcon service={d.service} size={13} />
                        <span
                          className="prose"
                          style={{
                            flex: 1,
                            minWidth: 0,
                            fontSize: 15,
                            lineHeight: 1.4,
                            overflow: 'hidden',
                            whiteSpace: 'nowrap',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {d.text}
                        </span>
                        {d.source === 'ai' && !d.imageUrl && (
                          <span
                            style={{
                              fontSize: 10.5,
                              fontWeight: 600,
                              color: 'var(--accent)',
                              background: 'color-mix(in srgb, var(--accent) 13%, transparent)',
                              border: '1px solid color-mix(in srgb, var(--accent) 28%, transparent)',
                              borderRadius: 100,
                              padding: '3px 8px',
                              whiteSpace: 'nowrap',
                              flex: '0 0 auto',
                            }}
                          >
                            Needs a visual
                          </span>
                        )}
                        <span className="pill">{d.pillar}</span>
                        {approved.has(d.id) && (
                          <span
                            title="Your client approved this one"
                            style={{
                              fontSize: 10.5,
                              fontWeight: 700,
                              color: 'var(--ok-ink, var(--accent-ink))',
                              background: 'var(--ok, var(--accent))',
                              borderRadius: 100,
                              padding: '3px 8px',
                              whiteSpace: 'nowrap',
                              flex: '0 0 auto',
                            }}
                          >
                            Approved
                          </span>
                        )}
                        {(clientNotes[d.id]?.length ?? 0) > 0 && (
                          <span
                            title={`${clientNotes[d.id]!.length} note${clientNotes[d.id]!.length === 1 ? '' : 's'} from your client`}
                            style={{
                              fontSize: 10.5,
                              fontWeight: 700,
                              color: 'var(--accent-ink)',
                              background: 'var(--accent)',
                              borderRadius: 100,
                              padding: '3px 8px',
                              whiteSpace: 'nowrap',
                              flex: '0 0 auto',
                            }}
                          >
                            {clientNotes[d.id]!.length} {clientNotes[d.id]!.length === 1 ? 'note' : 'notes'}
                          </span>
                        )}
                        <span style={{ fontSize: 11.5, color: 'var(--ink-subtle)', fontVariantNumeric: 'tabular-nums' }}>
                          {fmtTime(d.dueAt, brand?.channels.find((c) => c.id === d.channelId)?.timezone)}
                        </span>
                      </button>
                      <button
                        className="row-delete"
                        aria-label="Delete this post"
                        title="Delete this post"
                        onClick={() => setDrafts((list) => list.filter((x) => x.id !== d.id))}
                      >
                        ×
                      </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            ),
          )}

          {(() => {
            // Say what is actually true: which days still have a slot you can write into.
            // The old line listed every day with no drafts and called it "empty", which
            // was wrong for a paused day — there is nothing there to write into — and it
            // repeated what the rows already show.
            const open = emptySlots
              .map((slots, i) => ({ i, n: slots.length }))
              .filter((d) => d.n > 0)
            if (open.length === 0) return null
            const total = open.reduce((sum, d) => sum + d.n, 0)
            const names = open.map((d) => DAYS[d.i])
            const dayList =
              names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
            return (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 2 }}>
                <span style={{ fontSize: 11.5, color: 'var(--ink-subtle)' }}>
                  {total === 1 ? '1 open slot on ' : `${total} open slots on `}
                  {dayList}
                </span>
                <button
                  className="btn-ghost"
                  onClick={() => setComposing(defaultSlot())}
                  style={{ fontSize: 12, padding: '5px 11px' }}
                >
                  Write one
                </button>
              </div>
            )
          })()}

          {inReview.length > 0 && (
            <div data-tour="sections" style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: 10.5,
                  fontWeight: 700,
                  letterSpacing: '.08em',
                  color: 'var(--ink-subtle)',
                  textTransform: 'uppercase',
                }}
              >
                In review
                <span style={{ fontWeight: 500, letterSpacing: 0, textTransform: 'none', fontSize: 11.5 }}>
                  {inReview.length}
                </span>
              </div>
              {inReview.map((d) => (
                <div
                  key={d.id}
                  data-draft-id={d.id}
                  className="post-row"
                  style={{
                    background: 'var(--surface)',
                    borderRadius: 12,
                    padding: '11px 15px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 11,
                    color: 'var(--ink)',
                  }}
                >
                  <span className="lamp lamp-wait" />
                  <PlatformIcon service={d.service} size={13} />
                  <button
                    onClick={() => {
                      setPreflight(d)
                      setFocusId(d.id)
                    }}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      textAlign: 'left',
                      background: 'none',
                      border: 0,
                      padding: 0,
                      color: 'inherit',
                      cursor: 'pointer',
                      fontSize: 14.5,
                      lineHeight: 1.4,
                      overflow: 'hidden',
                      whiteSpace: 'nowrap',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {d.text}
                  </button>
                  <span className="pill">{d.pillar}</span>
                  {(clientNotes[d.id]?.length ?? 0) > 0 && (
                    <span
                      title={`${clientNotes[d.id]!.length} note${clientNotes[d.id]!.length === 1 ? '' : 's'} from your client`}
                      style={{
                        fontSize: 10.5,
                        fontWeight: 700,
                        color: 'var(--accent-ink)',
                        background: 'var(--accent)',
                        borderRadius: 100,
                        padding: '3px 8px',
                        whiteSpace: 'nowrap',
                        flex: '0 0 auto',
                      }}
                    >
                      {clientNotes[d.id]!.length} {clientNotes[d.id]!.length === 1 ? 'note' : 'notes'}
                    </span>
                  )}
                  <span
                    title="A Buffer draft, waiting on your client"
                    style={{
                      fontSize: 10.5,
                      fontWeight: 700,
                      color: 'var(--ink-muted)',
                      background: 'var(--surface-2)',
                      borderRadius: 100,
                      padding: '3px 8px',
                      whiteSpace: 'nowrap',
                      flex: '0 0 auto',
                    }}
                  >
                    Waiting
                  </span>
                  <button
                    className="btn-ghost"
                    onClick={(e) => {
                      e.stopPropagation()
                      // Two taps: a delete that removes the post from Buffer as well is
                      // not something to do by accident.
                      if (confirmDelete !== d.id) {
                        setConfirmDelete(d.id)
                        window.setTimeout(
                          () => setConfirmDelete((c) => (c === d.id ? null : c)),
                          4000,
                        )
                        return
                      }
                      setConfirmDelete(null)
                      void deleteDraft(d)
                    }}
                    title="Remove this post and its Buffer draft"
                    style={{
                      fontSize: 11.5,
                      padding: '4px 10px',
                      flex: '0 0 auto',
                      ...(confirmDelete === d.id
                        ? { background: 'var(--stop)', color: '#fff', borderColor: 'var(--stop)' }
                        : {}),
                    }}
                  >
                    {confirmDelete === d.id ? 'Confirm' : 'Delete'}
                  </button>
                </div>
              ))}
            </div>
          )}

          {cleared.length > 0 && (
            <div data-tour="sections" style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: 10.5,
                  fontWeight: 700,
                  letterSpacing: '.08em',
                  color: 'var(--ink-subtle)',
                  textTransform: 'uppercase',
                }}
              >
                Cleared
                <span style={{ fontWeight: 500, letterSpacing: 0, textTransform: 'none', fontSize: 11.5 }}>
                  {cleared.length}
                </span>
              </div>
              {cleared.map((d) => (
                <button
                  key={d.id} data-draft-id={d.id}
                  className="post-row"
                  onClick={() => {
                    setPreflight(d)
                    setFocusId(d.id)
                  }}
                  style={{
                    textAlign: 'left',
                    background: 'var(--surface)',
                    border: 0,
                    borderRadius: 12,
                    padding: '11px 15px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 11,
                    color: 'var(--ink)',
                    opacity: 0.7,
                  }}
                >
                  <span className="lamp lamp-ok" />
                  <PlatformIcon service={d.service} size={13} />
                  {d.imageUrl && (
                    <img
                      src={d.imageUrl}
                      alt=""
                      width={26}
                      height={26}
                      style={{ borderRadius: 5, objectFit: 'cover', flex: '0 0 auto' }}
                    />
                  )}
                  <span
                    className="prose"
                    style={{
                      flex: 1,
                      minWidth: 0,
                      fontSize: 14.5,
                      lineHeight: 1.4,
                      overflow: 'hidden',
                      whiteSpace: 'nowrap',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {d.text}
                  </span>
                  <span className="pill">{d.pillar}</span>
                  {removedInBuffer.has(d.id) ? (
                    <span
                      title="This post was deleted in Buffer. Greenroom kept the record."
                      style={{
                        fontSize: 10.5,
                        fontWeight: 700,
                        color: 'var(--ink-muted)',
                        background: 'var(--surface-2)',
                        borderRadius: 100,
                        padding: '3px 8px',
                        whiteSpace: 'nowrap',
                        flex: '0 0 auto',
                      }}
                    >
                      Removed in Buffer
                    </span>
                  ) : approved.has(d.id) ? (
                    <span
                      title="Your client approved this one"
                      style={{
                        fontSize: 10.5,
                        fontWeight: 700,
                        color: 'var(--ok-ink, var(--accent-ink))',
                        background: 'var(--ok, var(--accent))',
                        borderRadius: 100,
                        padding: '3px 8px',
                        whiteSpace: 'nowrap',
                        flex: '0 0 auto',
                      }}
                    >
                      Approved
                    </span>
                  ) : null}
                  {(clientNotes[d.id]?.length ?? 0) > 0 && (
                    <span
                      title={`${clientNotes[d.id]!.length} note${clientNotes[d.id]!.length === 1 ? '' : 's'} from your client`}
                      style={{
                        fontSize: 10.5,
                        fontWeight: 700,
                        color: 'var(--accent-ink)',
                        background: 'var(--accent)',
                        borderRadius: 100,
                        padding: '3px 8px',
                        whiteSpace: 'nowrap',
                        flex: '0 0 auto',
                      }}
                    >
                      {clientNotes[d.id]!.length} {clientNotes[d.id]!.length === 1 ? 'note' : 'notes'}
                    </span>
                  )}

                  <span style={{ fontSize: 11.5, color: 'var(--ink-subtle)', fontVariantNumeric: 'tabular-nums' }}>
                    {fmtTime(d.dueAt, brand?.channels.find((c) => c.id === d.channelId)?.timezone)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* agent thread */}
      <aside
        id="agent-panel"
        style={{
          borderLeft: agentOpen ? '1px solid var(--line)' : '0 solid transparent',
          padding: agentOpen ? '24px 20px' : '24px 0',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          overflow: 'hidden',
          minWidth: 0,
          transition: 'padding 320ms cubic-bezier(.4,0,.2,1)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <span style={{ width: 24, height: 24, borderRadius: '50%', background: 'var(--accent)', flex: '0 0 auto' }} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap' }}>Greenroom</div>
            <div style={{ fontSize: 11.5, color: 'var(--ink-subtle)', whiteSpace: 'nowrap' }}>
              {planning ? 'Working on this week' : 'Standing by'}
            </div>
          </div>
          <button
            onClick={() => setAgentOpen(false)}
            aria-label="Hide the agent"
            style={{
              marginLeft: 'auto',
              background: 'none',
              border: 0,
              color: 'var(--ink-subtle)',
              fontSize: 16,
              lineHeight: 1,
              padding: '0 2px',
            }}
          >
            ×
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto' }}>
          <AgentThread thread={thread} busy={thinking} onDecide={decide} />
        </div>

        {shareLink && (
          <div
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--accent)',
              borderRadius: 10,
              padding: '10px 12px',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--ink-subtle)' }}>Client review link</div>
            <a
              href={shareLink}
              target="_blank"
              rel="noreferrer"
              style={{ fontSize: 11.5, color: 'var(--accent)', wordBreak: 'break-all', lineHeight: 1.4 }}
            >
              {shareLink.replace(/^https?:\/\//, '')}
            </a>
            <button
              onClick={() => navigator.clipboard?.writeText(shareLink)}
              style={{
                alignSelf: 'flex-start',
                background: 'none',
                border: 0,
                color: 'var(--ink-muted)',
                fontSize: 11.5,
                fontWeight: 600,
                padding: 0,
              }}
            >
              Copy again
            </button>
          </div>
        )}

        {thinking && (
          <div className="card" style={{ padding: '12px 15px', display: 'flex', alignItems: 'center', gap: 6 }}>
            <span className="dot" />
            <span className="dot" style={{ animationDelay: '160ms' }} />
            <span className="dot" style={{ animationDelay: '320ms' }} />
            <span style={{ fontSize: 12, color: 'var(--ink-subtle)', marginLeft: 4 }}>Working on it</span>
          </div>
        )}

        {drafts.length > 0 && (
          <button className="btn-ghost" onClick={() => plan()} disabled={planning || thinking} style={{ opacity: planning ? 0.6 : 1 }}>
            {planning ? 'Planning…' : 'Re-plan the week'}
          </button>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault()
            ask()
          }}
          style={{ display: 'flex', gap: 8, alignItems: 'center' }}
        >
          <input
            value={chat}
            onChange={(e) => setChat(e.target.value)}
            placeholder={drafts.length ? 'Ask for a change, or what needs a visual…' : 'Ask for anything'}
            style={{
              flex: 1,
              minWidth: 0,
              background: 'var(--surface)',
              border: '1px solid var(--line)',
              borderRadius: 100,
              padding: '11px 15px',
              fontSize: 13,
              color: 'var(--ink)',
              outline: 'none',
            }}
          />
          <button
            type="submit"
            disabled={thinking || !chat.trim()}
            style={{
              background: 'var(--accent)',
              color: 'var(--accent-ink)',
              border: 0,
              borderRadius: '50%',
              width: 38,
              height: 38,
              fontSize: 14,
              fontWeight: 700,
              flex: '0 0 auto',
              opacity: thinking || !chat.trim() ? 0.45 : 1,
            }}
            aria-label="Send"
          >
            ↑
          </button>
        </form>
      </aside>

      {preflight && brand && (
        <Preflight
          draft={preflight}
          channels={brand.channels}
          queued={queued}
          atLimit={atLimit}
          // Already sent? Say so on the button. It stayed lit before and only explained
          // itself after a click, which reads as "this will send it again".
          postState={
            approved.has(preflight.id)
              ? 'cleared'
              : sent.has(preflight.id)
                ? 'in-review'
                : undefined
          }
          notes={
            (clientNotes[preflight.id]?.length ?? 0) > 0
              ? clientNotes[preflight.id]
              : noteFocus && pendingNote
                ? [{ id: 'notice', authorName: pendingNote.author, text: pendingNote.text, createdAt: pendingNote.at }]
                : []
          }
          focusNote={noteFocus}
          onClose={() => {
            setPreflight(null)
            setFocusId(null)
            setNoteFocus(false)
            setPendingNote(null)
            // Leaving the post drops it from the address, so the link reflects what is open.
            try {
              const u = new URL(window.location.href)
              u.searchParams.delete('post')
              window.history.replaceState(null, '', u.toString())
            } catch {
              /* a blocked history API only costs the deep link */
            }
          }}
          onSend={sendToReview}
        sendLabel={brand?.accountType === 'client' ? 'Send to review' : 'Schedule it'}
          onUpdate={(patch) =>
            setDrafts((list) =>
              list.map((x) =>
                x.id === preflight.id
                  ? { ...x, ...patch, chars: (patch.text ?? x.text).length }
                  : x,
              ),
            )
          }
          onAddVariant={(variant) =>
            // An adapted version becomes a post of its own, on the same day and time,
            // so it gets its own row, its own comments and its own cleared state.
            setDrafts((list) =>
              list.some((x) => x.id === variant.id) ? list : [...list, variant],
            )
          }
        />
      )}

      {composing && brand && (
        <Composer
          channels={brand.channels}
          defaultDate={composing}
          onClose={() => setComposing(null)}
          onSave={(added) => {
            setDrafts((d) => [...d, ...added])
            setComposing(null)
            setThread((t) => [
              ...t,
              {
                kind: 'agent' as const,
                id: `manual-${Date.now()}`,
                text: `Added ${added.length} ${added.length === 1 ? 'post' : 'posts'} you wrote. Open one to check it before it goes anywhere.`,
              },
            ])
          }}
        />
      )}

      <style>{`
        @keyframes rise { from { opacity: 0; transform: translateY(8px) } to { opacity: 1; transform: none } }
        @keyframes pulse { 0%, 100% { opacity: .25; transform: scale(.8) } 50% { opacity: 1; transform: scale(1) } }
        .dot { width: 6px; height: 6px; border-radius: 50%; background: var(--accent); display: inline-block; animation: pulse 1.1s ease-in-out infinite }
        @media (prefers-reduced-motion: reduce) { * { animation: none !important } }
      `}</style>
    </main>
  )
}

const navBtn: React.CSSProperties = {
  width: 32,
  height: 32,
  padding: 0,
  borderRadius: '50%',
  fontSize: 14,
  display: 'grid',
  placeItems: 'center',
}
