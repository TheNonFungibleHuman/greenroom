'use client'

import Link from 'next/link'
import Logo from '@/components/Logo'
import WorkspaceNav from '@/components/WorkspaceNav'
import ThemeSwitcher from '@/components/ThemeSwitcher'
import NotificationBell from '@/components/NotificationBell'
import { readOwnerName } from '@/components/OwnerNameField'
import { useEffect, useRef, useState } from 'react'
import type { Brand } from '@/lib/data'

export const RAIL_COLLAPSED_KEY = 'gr-rail-collapsed'

export function readRailCollapsed(): boolean {
  if (typeof window === 'undefined') return true
  try {
    const raw = window.localStorage.getItem(RAIL_COLLAPSED_KEY)
    if (raw === null) return true
    if (raw === 'false' || raw === '0') return false
    return true
  } catch {
    return true
  }
}

/** Two letters at most, from whatever we are allowed to call the person. */
function monogram(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return 'GR'
  const letters = words.length === 1 ? words[0].slice(0, 2) : words[0][0] + words[words.length - 1][0]
  return letters.toUpperCase()
}

/**
 * The workspace rail.
 *
 * Week and Calendar share it so moving between them does not feel like moving
 * between two products. On a wide screen it is a 212px column; collapsed it is
 * Gestalt's 52px icon dock, where every control earns its space through a
 * tooltip rather than a label.
 *
 * The shell owns the column width (64px / 236px in the page grids), so the rail
 * fills its track and controls its own padding: 6px each side in the dock is a
 * 52px dock, 12px in the expanded rail is a 212px column.
 */
export default function Rail({
  brand,
  collapsed,
  onToggle,
  onNewPost,
  onToggleAssistant,
  onToggleAi,
  aiActive = false,
  aiAlert = false,
}: {
  brand: Brand | null
  collapsed: boolean
  onToggle: () => void
  onNewPost?: () => void
  onToggleAssistant?: () => void
  onToggleAi?: () => void
  aiActive?: boolean
  aiAlert?: boolean
}) {
  // Buffer's organisation name is "My Organization" by default, which is not a person.
  // What they typed in Account wins; a real organisation name is the fallback.
  const [ownerName, setOwnerName] = useState('')
  useEffect(() => {
    const typed = readOwnerName()
    const fallback =
      brand?.ownerName && !/^my organi[sz]ation$/i.test(brand.ownerName) ? brand.ownerName : ''
    setOwnerName(typed || fallback)
  }, [brand])

  const expanded = !collapsed
  // Two names for the same control: the brief's `onToggleAssistant` and the
  // shorter `onToggleAi`. Either one wires the rail's AI button.
  const toggleAssistant = onToggleAssistant ?? onToggleAi
  const who = ownerName || brand?.orgName || 'Your account'
  const account = brand?.accountType === 'client' ? 'Client work' : 'Personal'

  const [tipWarm, setTipWarm] = useState(false)
  const enterTimer = useRef<number | null>(null)
  const leaveTimer = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (enterTimer.current !== null) window.clearTimeout(enterTimer.current)
      if (leaveTimer.current !== null) window.clearTimeout(leaveTimer.current)
    }
  }, [])

  function handleRailPointerEnter(e: React.PointerEvent<HTMLElement>) {
    if (e.pointerType === 'touch') return
    if (leaveTimer.current !== null) {
      window.clearTimeout(leaveTimer.current)
      leaveTimer.current = null
    }
    if (tipWarm || enterTimer.current !== null) return
    enterTimer.current = window.setTimeout(() => {
      enterTimer.current = null
      setTipWarm(true)
    }, 280)
  }

  function handleRailPointerLeave() {
    if (enterTimer.current !== null) {
      window.clearTimeout(enterTimer.current)
      enterTimer.current = null
    }
    if (!tipWarm) return
    if (leaveTimer.current !== null) window.clearTimeout(leaveTimer.current)
    leaveTimer.current = window.setTimeout(() => {
      leaveTimer.current = null
      setTipWarm(false)
    }, 220)
  }

  const newPostInner = (
    <>
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M12 5v14M5 12h14" />
      </svg>
      {expanded && <span className="gr-rail-label">New post</span>}
    </>
  )

  const assistantInner = (
    <>
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 3.5l1.7 5.3 5.3 1.7-5.3 1.7L12 17.5l-1.7-5.3L5 10.5l5.3-1.7z" />
        <path d="M18.5 16.5l.7 2.3 2.3.7-2.3.7-.7 2.3-.7-2.3-2.3-.7 2.3-.7z" />
      </svg>
      {expanded && <span className="gr-rail-label">Assistant</span>}
      {aiAlert && <span className="gr-rail-pip" aria-hidden="true" />}
    </>
  )

  return (
    <aside
      className="gr-rail"
      data-expanded={expanded}
      data-tip-warm={tipWarm ? 'true' : undefined}
      aria-label="Workspace"
      onPointerEnter={handleRailPointerEnter}
      onPointerLeave={handleRailPointerLeave}
    >
      <div className="gr-rail-head">
        <Link
          href="/week"
          className="gr-rail-brand"
          aria-label="Greenroom — this week"
          prefetch
        >
          {expanded ? (
            <Logo withWordmark size={24} wordmarkSize={17} />
          ) : (
            <Logo size={24} />
          )}
        </Link>
        <button
          type="button"
          className="gr-rail-toggle gr-tip"
          onClick={onToggle}
          aria-label={expanded ? 'Collapse the rail' : 'Expand the rail'}
          aria-expanded={expanded}
          aria-controls="gr-workspace-nav"
          data-tip={expanded ? 'Collapse' : 'Expand'}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            {expanded ? <path d="M10 3.5 5.5 8l4.5 4.5" /> : <path d="M6 3.5 10.5 8 6 12.5" />}
          </svg>
        </button>
      </div>

      <div id="gr-workspace-nav" className="gr-rail-navwrap">
        <WorkspaceNav vertical dock={!expanded} withBell={false} />
      </div>

      <div className="gr-rail-actions gr-rail-only-desktop">
        {onNewPost ? (
          <button
            type="button"
            className={`gr-rail-action${!expanded ? ' gr-tip' : ''}`}
            onClick={onNewPost}
            aria-label="New post"
            data-tip={!expanded ? 'New post' : undefined}
          >
            {newPostInner}
          </button>
        ) : (
          <Link
            href="/week?compose=1"
            prefetch
            className={`gr-rail-action${!expanded ? ' gr-tip' : ''}`}
            aria-label="New post"
            data-tip={!expanded ? 'New post' : undefined}
          >
            {newPostInner}
          </Link>
        )}
        {toggleAssistant ? (
          <button
            type="button"
            className={`gr-rail-action${!expanded ? ' gr-tip' : ''}`}
            onClick={toggleAssistant}
            aria-label="Plan with the assistant"
            aria-pressed={aiActive}
            data-active={aiActive ? 'true' : 'false'}
            data-tip={!expanded ? 'Assistant' : undefined}
          >
            {assistantInner}
          </button>
        ) : (
          <Link
            href="/week?assistant=1"
            prefetch
            className={`gr-rail-action${!expanded ? ' gr-tip' : ''}`}
            aria-label="Plan with the assistant"
            data-active={aiActive ? 'true' : 'false'}
            data-tip={!expanded ? 'Assistant' : undefined}
          >
            {assistantInner}
          </Link>
        )}
      </div>

      <div className="gr-rail-foot">
        <NotificationBell vertical dock={!expanded} />
        <ThemeSwitcher compact layout={expanded ? 'row' : 'grid'} />
        <Link
          href="/profile"
          className={`gr-rail-owner${!expanded ? ' gr-tip' : ''}`}
          aria-label={`${who} — account settings`}
          data-tip={!expanded ? who : undefined}
          prefetch
        >
          <span className="gr-rail-avatar" aria-hidden="true">
            {monogram(who)}
          </span>
          {expanded && (
            <span className="gr-rail-owner-meta">
              <strong>{who}</strong>
              <small>{account}</small>
            </span>
          )}
        </Link>
      </div>
    </aside>
  )
}
