'use client'

import { useState, type KeyboardEvent } from 'react'
import PlatformIcon from '../PlatformIcon'

type DeskTab = 'preview' | 'review' | 'history'

const DESK_TABS: { id: DeskTab; label: string }[] = [
  { id: 'preview', label: 'Preview' },
  { id: 'review', label: 'Review' },
  { id: 'history', label: 'History' },
]

const WEEK_STRIP = [
  { day: 'Mon', date: '23', slot: '09:00', state: 'cleared' as const },
  { day: 'Tue', date: '24', slot: '14:30', state: 'now' as const },
  { day: 'Wed', date: '25', slot: '09:00', state: 'target' as const },
  { day: 'Thu', date: '26', slot: '09:00', state: 'cleared' as const },
  { day: 'Fri', date: '27', slot: '14:30', state: 'draft' as const },
  { day: 'Sat', date: '28', slot: '10:00', state: 'open' as const },
  { day: 'Sun', date: '29', slot: '16:00', state: 'cleared' as const },
]

const DEMO_POST = {
  client: 'Meridian Travel',
  monogram: 'MT',
  title: 'Nights on the ground',
  meta: 'Wed 25 Nov, 09:00 · Europe/London · Opinion',
  service: 'threads' as const,
  channelLabel: 'Threads',
  slot: 'Wed 09:00',
  waitingText: 'Everyone goes to Lisbon in July. Go in October and the same city has room for you.',
  approvedText:
    'Everyone goes to Lisbon in July. Go in October, or add Porto, and the city has room.',
  clientNote: 'Add Porto if we can — October in the north fits our autumn guide.',
  approvedNote: 'Edit saved. Approved for Wed 09:00.',
}

interface WaitingPostGateProps {
  variant?: 'hero' | 'passed'
}

export default function WaitingPostGate({ variant = 'hero' }: WaitingPostGateProps) {
  const [approved, setApproved] = useState(false)
  const [tab, setTab] = useState<DeskTab>('preview')

  if (variant === 'passed') {
    return (
      <div className="gr-passed-card" data-slot="close-gate" data-kind="product" data-ui="">
        <div className="gr-desk-top">
          <div className="gr-desk-client">
            <span className="gr-monogram" aria-hidden="true">
              {DEMO_POST.monogram}
            </span>
            <div className="gr-desk-client-text">
              <span className="gr-desk-client-name">{DEMO_POST.client}</span>
              <span className="gr-desk-client-sub">
                <PlatformIcon service={DEMO_POST.service} size={13} brand={false} />
                <span>{DEMO_POST.channelLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{DEMO_POST.slot}</span>
              </span>
            </div>
          </div>

          <span className="gr-chip" data-tone="ok">
            Approved · Queued in Buffer
          </span>
        </div>

        <p className="gr-gate-body">{DEMO_POST.approvedText}</p>

        <div className="gr-passed-foot">
          <span className="gr-desk-cue">
            <span className="gr-cue-lamp is-ok" aria-hidden="true" />
            <span>Approved by Marta Reis · Moved to Buffer queue</span>
          </span>
        </div>
      </div>
    )
  }

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex = -1
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % DESK_TABS.length
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + DESK_TABS.length) % DESK_TABS.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = DESK_TABS.length - 1
    if (nextIndex === -1) return

    event.preventDefault()
    const nextTab = DESK_TABS[nextIndex].id
    setTab(nextTab)
    document.getElementById(`hero-desk-tab-${nextTab}`)?.focus()
  }

  const activeText = approved ? DEMO_POST.approvedText : DEMO_POST.waitingText
  const charCount = activeText.length
  const litPct = Math.min(100, Math.round((charCount / 500) * 100))

  const historyEntries = [
    ...(approved
      ? [{ label: 'Approved by Marta Reis', time: 'Just now', fresh: true }]
      : []),
    { label: 'Sent to Meridian for review', time: 'Mon 23 Nov, 16:44', fresh: !approved },
    { label: 'Preflight cleared (4/4)', time: 'Mon 23 Nov, 16:40', fresh: false },
    { label: 'Drafted by Greenroom AI', time: 'Mon 23 Nov, 14:02', fresh: false },
  ]

  return (
    <div className="gr-desk" data-slot="hero-gate" data-kind="product" data-ui="">
      <div className="gr-desk-top">
        <div className="gr-desk-client">
          <span className="gr-monogram" aria-hidden="true">
            {DEMO_POST.monogram}
          </span>
          <div className="gr-desk-client-text">
            <span className="gr-desk-client-name">{DEMO_POST.client}</span>
            <span className="gr-desk-client-sub">Week of Nov 23 – 29</span>
          </div>
        </div>

        <div className="gr-desk-status" aria-live="polite">
          <span
            className={`gr-cue-lamp ${approved ? 'is-ok' : 'is-wait'}`}
            aria-hidden="true"
          />
          <span className="gr-chip" data-tone={approved ? 'ok' : 'wait'}>
            {approved ? 'Approved · Ready for Buffer' : 'Waiting'}
          </span>
        </div>
      </div>

      {/* Mini 7-day Gestalt cue-dial tick strip */}
      <div className="gr-mini-strip" aria-label="Seven-day posting cue dial">
        {WEEK_STRIP.map((col) => {
          const isTarget = col.state === 'target'
          const isNow = col.state === 'now'
          const pinTone = isTarget
            ? approved
              ? 'is-ok'
              : 'is-wait'
            : col.state === 'open'
              ? 'is-open'
              : col.state === 'draft'
                ? 'is-draft'
                : isNow
                  ? 'is-now'
                  : 'is-cleared'
          return (
            <div
              key={col.day}
              className={`gr-mini-col ${isTarget ? 'is-selected' : ''} ${isNow ? 'is-today' : ''}`}
            >
              <span className="gr-mini-day">{col.day}</span>
              <span className="gr-mini-num">{col.date}</span>
              <div className="gr-mini-dial" aria-hidden="true">
                <span className="gr-mini-ticks" />
                <span className={`gr-mini-pin ${pinTone}`} />
              </div>
            </div>
          )
        })}
      </div>

      {/* Live Meridian Travel post inspector card */}
      <div className="gr-desk-card">
        <div className="gr-desk-card-head">
          <div className="gr-desk-post-title-row">
            <h2 className="gr-desk-post-title">{DEMO_POST.title}</h2>
            <span className="gr-chip">
              <PlatformIcon service={DEMO_POST.service} size={12} brand={false} />
              <span>{DEMO_POST.channelLabel}</span>
            </span>
          </div>
          <p className="gr-desk-post-meta">{DEMO_POST.meta}</p>
        </div>

        <div
          className="gr-seg gr-desk-tabs"
          role="tablist"
          aria-label="Hero post inspector"
        >
          {DESK_TABS.map((item, index) => {
            const selected = tab === item.id
            return (
              <button
                key={item.id}
                id={`hero-desk-tab-${item.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => setTab(item.id)}
                onKeyDown={(e) => handleTabKeyDown(e, index)}
              >
                {item.label}
              </button>
            )
          })}
        </div>

        <div className="gr-desk-panels">
          <div
            role="tabpanel"
            aria-labelledby="hero-desk-tab-preview"
            hidden={tab !== 'preview'}
            className="gr-desk-panel"
          >
            <p key={approved ? 'approved' : 'waiting'} className="gr-gate-body gr-gate-swap">
              {activeText}
            </p>
            <div className="gr-desk-preflight-mini">
              <div className="gr-desk-preflight-row">
                <span>Preflight</span>
                <span className="gr-desk-preflight-count">4 / 4 · {charCount} / 500 UTF-16</span>
              </div>
              <div
                className="gr-ruler"
                style={{ '--lit': `${litPct}%` } as React.CSSProperties}
                aria-hidden="true"
              />
            </div>
          </div>

          <div
            role="tabpanel"
            aria-labelledby="hero-desk-tab-review"
            hidden={tab !== 'review'}
            className="gr-desk-panel"
          >
            <div className="gr-link-well">
              <span className="gr-link-url">greenroom.app/r/meridian</span>
              <span className="gr-chip" data-tone={approved ? 'ok' : 'wait'}>
                {approved ? 'Approved' : 'Shared with Marta Reis'}
              </span>
            </div>
            <div className="gr-client-note-card">
              <span className="gr-avatar-sm" aria-hidden="true">
                MR
              </span>
              <div className="gr-client-note-body">
                <div className="gr-client-note-head">
                  <strong>Marta Reis</strong>
                  <span>{approved ? 'Just now' : 'Mon 23 Nov, 18:12'}</span>
                </div>
                <p>{approved ? DEMO_POST.approvedNote : DEMO_POST.clientNote}</p>
              </div>
            </div>
          </div>

          <div
            role="tabpanel"
            aria-labelledby="hero-desk-tab-history"
            hidden={tab !== 'history'}
            className="gr-desk-panel"
          >
            <ul className="gr-hist-list">
              {historyEntries.map((entry) => (
                <li
                  key={entry.label}
                  className={`gr-hist-item ${entry.fresh ? 'is-fresh' : ''}`}
                >
                  <span className="gr-hist-dot" aria-hidden="true" />
                  <span className="gr-hist-label">{entry.label}</span>
                  <span className="gr-hist-time">{entry.time}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="gr-gate-foot">
        <span className="gr-gate-state">
          {approved ? 'Approved · Ready for Buffer' : 'Draft in Buffer · Holds until approved'}
        </span>
        <button
          type="button"
          className={`gr-gate-action ${approved ? 'is-reset' : 'is-primary'}`}
          onClick={() => setApproved((value) => !value)}
          aria-pressed={approved}
        >
          {approved ? 'Reset demo' : 'Approve post'}
        </button>
      </div>
    </div>
  )
}
