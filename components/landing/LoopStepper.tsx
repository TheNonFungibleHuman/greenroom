'use client'

import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import PlatformIcon from '../PlatformIcon'

gsap.registerPlugin(ScrollTrigger)

type StageId = 'read' | 'draft' | 'check' | 'approve'
type AdaptChannel = 'threads' | 'linkedin' | 'twitter'

const STAGES: {
  id: StageId
  label: string
  title: string
  summary: string
}[] = [
  {
    id: 'read',
    label: 'Read',
    title: 'Read the week',
    summary: 'Reads your brief and Buffer cadence, honoring paused days.',
  },
  {
    id: 'draft',
    label: 'Draft',
    title: 'Draft from brief',
    summary: 'AI drafts in your voice across Threads, LinkedIn, and X.',
  },
  {
    id: 'check',
    label: 'Check',
    title: 'Run preflight',
    summary: 'Checks UTF-16 limits, visuals, duplicates, and daily caps.',
  },
  {
    id: 'approve',
    label: 'Approve',
    title: 'Hold for review',
    summary: 'Client signs off on /r/meridian before Buffer ever queues it.',
  },
]

const ADAPTED_VARIANTS: Record<
  AdaptChannel,
  {
    label: string
    limit: number
    text: string
  }
> = {
  threads: {
    label: 'Threads',
    limit: 500,
    text: 'Everyone goes to Lisbon in July. Go in October and the same city has room for you.',
  },
  linkedin: {
    label: 'LinkedIn',
    limit: 3000,
    text: 'Everyone goes to Lisbon in July. Go in October and the same city has room for you.\n\nThree nights in Porto, two in the Douro, and one train between them — no internal flights, no midday transfers.',
  },
  twitter: {
    label: 'X',
    limit: 280,
    text: 'Everyone goes to Lisbon in July. Go in October instead: three nights in Porto, two in the Douro, one train between them.',
  },
}

const SCHEDULE_ROWS = [
  {
    service: 'linkedin' as const,
    channel: 'LinkedIn',
    slot: 'Tue 09:00',
    status: 'Scheduled',
    tone: 'ok' as const,
  },
  {
    service: 'threads' as const,
    channel: 'Threads',
    slot: 'Wed 09:00',
    status: 'Open slot',
    tone: 'wait' as const,
  },
  {
    service: 'threads' as const,
    channel: 'Threads',
    slot: 'Thu',
    status: 'Paused · Honored',
    tone: 'paused' as const,
  },
  {
    service: 'twitter' as const,
    channel: 'X',
    slot: 'Fri 14:30',
    status: 'Scheduled',
    tone: 'ok' as const,
  },
]

export default function LoopStepper() {
  const [stage, setStage] = useState<StageId>('read')
  const [adaptChannel, setAdaptChannel] = useState<AdaptChannel>('threads')
  const [loopApproved, setLoopApproved] = useState(false)

  const trackRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const barRefs = useRef<(HTMLSpanElement | null)[]>([])
  const stageIdxRef = useRef(0)

  useEffect(() => {
    const track = trackRef.current
    if (!track) return

    const mm = gsap.matchMedia()
    mm.add('(min-width: 961px) and (prefers-reduced-motion: no-preference)', () => {
      const quickBars = barRefs.current.map((bar) =>
        bar ? gsap.quickTo(bar, 'scaleX', { duration: 0.22, ease: 'power2.out' }) : null,
      )

      const updateBars = (rawProgress: number) => {
        const scaled = rawProgress * STAGES.length
        const idx = Math.min(STAGES.length - 1, Math.floor(scaled))
        const local = idx === STAGES.length - 1 && rawProgress >= 0.999 ? 1 : scaled - idx

        if (idx !== stageIdxRef.current) {
          stageIdxRef.current = idx
          setStage(STAGES[idx].id)
        }

        quickBars.forEach((fn, i) => {
          if (!fn) return
          if (i < idx) fn(1)
          else if (i === idx) fn(Math.max(0.08, Math.min(1, local)))
          else fn(0)
        })
      }

      updateBars(0)

      ScrollTrigger.create({
        trigger: track,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.55,
        onUpdate: (self) => updateBars(self.progress),
      })
    })

    return () => {
      mm.revert()
    }
  }, [])

  useEffect(() => {
    const panel = panelRef.current
    if (!panel || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const tween = gsap.fromTo(
      panel,
      { y: 8, opacity: 0.6 },
      { y: 0, opacity: 1, duration: 0.28, ease: 'power3.out', clearProps: 'transform,opacity' },
    )
    return () => {
      tween.kill()
    }
  }, [stage])

  const selectStage = (id: StageId) => {
    const idx = STAGES.findIndex((s) => s.id === id)
    stageIdxRef.current = idx
    setStage(id)

    const track = trackRef.current
    const desktop = window.matchMedia('(min-width: 961px)').matches
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (track && desktop && !reduced) {
      const scrollable = Math.max(1, track.offsetHeight - window.innerHeight)
      const trackTop = track.getBoundingClientRect().top + window.scrollY
      const target = trackTop + ((idx + 0.14) / STAGES.length) * scrollable
      window.scrollTo({ top: target, behavior: 'smooth' })
    }
  }

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next = -1
    if (event.key === 'ArrowRight') next = (index + 1) % STAGES.length
    else if (event.key === 'ArrowLeft') next = (index - 1 + STAGES.length) % STAGES.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = STAGES.length - 1
    if (next === -1) return

    event.preventDefault()
    selectStage(STAGES[next].id)
    document.getElementById(`loop-tab-${STAGES[next].id}`)?.focus()
  }

  const activeVariant = ADAPTED_VARIANTS[adaptChannel]
  const chars = activeVariant.text.length
  const rulerPct = Math.max(8, Math.min(100, Math.round((chars / activeVariant.limit) * 100)))

  return (
    <div ref={trackRef} className="gr-loop-track">
      <div className="gr-loop-sticky">
        <div className="gr-container">
          <div className="gr-head-block">
            <h2 id="loop-title">From Buffer draft to approved queue</h2>
            <p className="gr-lead">One post moves through four stages.</p>
          </div>

          <div className="gr-loop-grid">
            <ol className="gr-steps">
              {STAGES.map((item, idx) => {
                const active = stage === item.id
                return (
                  <li key={item.id} className={`gr-step ${active ? 'is-active' : ''}`}>
                    <span
                      ref={(el) => {
                        barRefs.current[idx] = el
                      }}
                      className="gr-step-bar"
                      aria-hidden="true"
                    />
                    <h3 className="gr-step-heading">
                      <button
                        type="button"
                        className="gr-step-btn"
                        onClick={() => selectStage(item.id)}
                        aria-current={active ? 'step' : undefined}
                      >
                        {item.title}
                      </button>
                    </h3>
                    <p className="gr-step-summary">{item.summary}</p>
                  </li>
                )
              })}
            </ol>

            <div className="gr-loop-panel" data-slot="loop-stage" data-kind="product" data-ui="">
              <div className="gr-seg gr-tablist" role="tablist" aria-label="Four stages of a post">
                {STAGES.map((item, idx) => {
                  const selected = stage === item.id
                  return (
                    <button
                      key={item.id}
                      id={`loop-tab-${item.id}`}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      tabIndex={selected ? 0 : -1}
                      onClick={() => selectStage(item.id)}
                      onKeyDown={(e) => handleTabKeyDown(e, idx)}
                    >
                      {item.label}
                    </button>
                  )
                })}
              </div>

              <div
                ref={panelRef}
                id={`loop-panel-${stage}`}
                role="tabpanel"
                aria-labelledby={`loop-tab-${stage}`}
                className="gr-stage-body"
              >
                {stage === 'read' && (
                  <>
                    <div className="gr-brief-box">
                      <span className="gr-chip">Brief</span>
                      <p>
                        Meridian Travel · Slow European rail & shoulder-season stays · No urgency
                        clichés.
                      </p>
                    </div>
                    <ul className="gr-stage-list">
                      {SCHEDULE_ROWS.map((row) => (
                        <li
                          key={`${row.channel}-${row.slot}`}
                          className={
                            row.tone === 'wait'
                              ? 'is-open'
                              : row.tone === 'paused'
                                ? 'is-paused'
                                : ''
                          }
                        >
                          <span className="gr-stage-ch">
                            <PlatformIcon service={row.service} size={15} brand={false} />
                            <span>{row.channel}</span>
                          </span>
                          <span className="gr-stage-time">{row.slot}</span>
                          <span className="gr-chip" data-tone={row.tone === 'paused' ? undefined : row.tone}>
                            {row.status}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </>
                )}

                {stage === 'draft' && (
                  <>
                    <div className="gr-stage-meta-bar">
                      <span className="gr-stage-ch">
                        <span className="gr-monogram gr-monogram-sm" aria-hidden="true">
                          MT
                        </span>
                        <span>AI drafts in your voice</span>
                      </span>

                      <div className="gr-channel-pills" role="group" aria-label="Channel adaptation">
                        {(['threads', 'linkedin', 'twitter'] as const).map((ch) => (
                          <button
                            key={ch}
                            type="button"
                            className="gr-channel-btn"
                            aria-pressed={adaptChannel === ch}
                            onClick={() => setAdaptChannel(ch)}
                          >
                            <PlatformIcon service={ch} size={13} brand={false} />
                            <span>{ADAPTED_VARIANTS[ch].label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <p key={adaptChannel} className="gr-stage-draft gr-gate-swap">
                      {activeVariant.text}
                    </p>

                    <div className="gr-stage-foot-row">
                      <span className="gr-hist-inline">
                        <span className="gr-hist-dot is-lit" aria-hidden="true" />
                        <span>Drafted by Greenroom AI · Mon 23 Nov, 14:02</span>
                      </span>
                      <span className="gr-tabular">
                        {chars} / {activeVariant.limit.toLocaleString('en-US')} UTF-16
                      </span>
                    </div>
                  </>
                )}

                {stage === 'check' && (
                  <>
                    <div className="gr-pf-head">
                      <span className="gr-stage-ch">
                        <PlatformIcon service={adaptChannel} size={15} brand={false} />
                        <span>Preflight · {activeVariant.label}</span>
                      </span>
                      <span className="gr-chip" data-tone="ok">
                        4 / 4
                      </span>
                    </div>

                    <div className="gr-pf-ruler-wrap">
                      <div className="gr-pf-ruler-meta">
                        <span>Character ruler</span>
                        <span className="gr-tabular">
                          {chars} / {activeVariant.limit.toLocaleString('en-US')} UTF-16
                        </span>
                      </div>
                      <div
                        className="gr-ruler"
                        style={{ '--lit': `${rulerPct}%` } as React.CSSProperties}
                        aria-hidden="true"
                      />
                    </div>

                    <ul className="gr-stage-checks">
                      <li>
                        <span className="gr-check-label">
                          <CheckGlyph />
                          <span>Fits {activeVariant.label}</span>
                        </span>
                        <span className="gr-tabular">
                          {chars} / {activeVariant.limit.toLocaleString('en-US')}
                        </span>
                      </li>
                      <li>
                        <span className="gr-check-label">
                          <CheckGlyph />
                          <span>Has a visual</span>
                        </span>
                        <span className="gr-tabular">1 image · 3:2</span>
                      </li>
                      <li>
                        <span className="gr-check-label">
                          <CheckGlyph />
                          <span>Not already queued</span>
                        </span>
                        <span className="gr-muted-meta">Unique in Buffer</span>
                      </li>
                      <li>
                        <span className="gr-check-label">
                          <CheckGlyph />
                          <span>Under the daily limit</span>
                        </span>
                        <span className="gr-tabular">1 of 2 today</span>
                      </li>
                    </ul>
                  </>
                )}

                {stage === 'approve' && (
                  <>
                    <div className="gr-link-well">
                      <span className="gr-link-url">greenroom.app/r/meridian</span>
                      <span className="gr-desk-cue">
                        <span
                          className={`gr-cue-lamp ${loopApproved ? 'is-ok' : 'is-wait'}`}
                          aria-hidden="true"
                        />
                        <span className="gr-chip" data-tone={loopApproved ? 'ok' : 'wait'}>
                          {loopApproved ? 'Queued in Buffer' : 'Waiting'}
                        </span>
                      </span>
                    </div>

                    <div className="gr-client-note-card">
                      <span className="gr-avatar-sm" aria-hidden="true">
                        MR
                      </span>
                      <div className="gr-client-note-body">
                        <div className="gr-client-note-head">
                          <strong>Marta Reis</strong>
                          <span>Mon 23 Nov, 18:12</span>
                        </div>
                        <p>
                          {loopApproved
                            ? 'Approved for Wed 09:00. Queued in Buffer.'
                            : 'Add Porto if we can — fits our autumn rail issue.'}
                        </p>
                      </div>
                    </div>

                    <ul className="gr-hist-list">
                      {loopApproved && (
                        <li className="gr-hist-item is-fresh">
                          <span className="gr-hist-dot" aria-hidden="true" />
                          <span className="gr-hist-label">Approved by Marta Reis</span>
                          <span className="gr-hist-time">Queued in Buffer</span>
                        </li>
                      )}
                      <li className={`gr-hist-item ${!loopApproved ? 'is-fresh' : ''}`}>
                        <span className="gr-hist-dot" aria-hidden="true" />
                        <span className="gr-hist-label">Sent to Meridian for review</span>
                        <span className="gr-hist-time">Mon 23 Nov, 16:44</span>
                      </li>
                      <li className="gr-hist-item">
                        <span className="gr-hist-dot" aria-hidden="true" />
                        <span className="gr-hist-label">Preflight cleared (4/4)</span>
                        <span className="gr-hist-time">Mon 23 Nov, 16:40</span>
                      </li>
                      <li className="gr-hist-item">
                        <span className="gr-hist-dot" aria-hidden="true" />
                        <span className="gr-hist-label">Drafted by Greenroom AI</span>
                        <span className="gr-hist-time">Mon 23 Nov, 14:02</span>
                      </li>
                    </ul>

                    <div className="gr-stage-approve-tray">
                      <span className="gr-muted-meta">
                        {loopApproved ? 'Cue-light green · Buffer queue active' : 'Holds as Buffer draft'}
                      </span>
                      <button
                        type="button"
                        className={`gr-gate-action ${loopApproved ? 'is-reset' : 'is-primary'}`}
                        onClick={() => setLoopApproved((v) => !v)}
                        aria-pressed={loopApproved}
                      >
                        {loopApproved ? 'Reset step' : 'Approve & queue'}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function CheckGlyph() {
  return (
    <svg className="gr-check-icon" width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <circle cx="7" cy="7" r="6" fill="currentColor" fillOpacity="0.16" />
      <path
        d="M4.4 7.1L6.1 8.8L9.7 5.2"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
