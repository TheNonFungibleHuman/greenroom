'use client'

import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import PlatformIcon from '../PlatformIcon'

gsap.registerPlugin(ScrollTrigger)

type StageId = 'read' | 'draft' | 'check' | 'approve'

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
    summary: 'Check Buffer slots first.',
  },
  {
    id: 'draft',
    label: 'Draft',
    title: 'Draft from brief',
    // The stage below shows a finished draft with a character count, so it describes
    // drafting, not note-taking: the agent writes from the brief, or you write it.
    summary: 'AI drafts it, or write it yourself.',
  },
  {
    id: 'check',
    label: 'Check',
    title: 'Run preflight',
    summary: 'Check limits and visuals.',
  },
  {
    id: 'approve',
    label: 'Approve',
    title: 'Hold for review',
    summary: 'Gate the queue on one link.',
  },
]

export default function LoopStepper() {
  const [stage, setStage] = useState<StageId>('read')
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
        bar ? gsap.quickTo(bar, 'scaleX', { duration: 0.22, ease: 'power2.out' }) : null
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
      { y: 10, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.32, ease: 'power3.out', clearProps: 'transform,opacity' }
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
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
    event.preventDefault()
    const next =
      event.key === 'ArrowRight'
        ? (index + 1) % STAGES.length
        : (index - 1 + STAGES.length) % STAGES.length
    selectStage(STAGES[next].id)
    document.getElementById(`loop-tab-${STAGES[next].id}`)?.focus()
  }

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
              <div className="gr-tablist" role="tablist" aria-label="Four stages of a post">
                {STAGES.map((item, idx) => (
                  <button
                    key={item.id}
                    id={`loop-tab-${item.id}`}
                    type="button"
                    role="tab"
                    aria-selected={stage === item.id}
                    aria-controls={`loop-panel-${item.id}`}
                    tabIndex={stage === item.id ? 0 : -1}
                    className={`gr-tab ${stage === item.id ? 'is-active' : ''}`}
                    onClick={() => selectStage(item.id)}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  >
                    {item.label}
                  </button>
                ))}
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
                    <p className="gr-stage-focus">Slot open: Wed 09:00 on Threads</p>
                    <ul className="gr-stage-list">
                      <li>
                        <span className="gr-stage-ch">
                          <PlatformIcon service="linkedin" size={15} brand={false} />
                          <span>LinkedIn</span>
                        </span>
                        <span className="gr-stage-time">Mon 09:00</span>
                        <span className="gr-stage-status">Scheduled</span>
                      </li>
                      <li>
                        <span className="gr-stage-ch">
                          <PlatformIcon service="twitter" size={15} brand={false} />
                          <span>X</span>
                        </span>
                        <span className="gr-stage-time">Tue 14:00</span>
                        <span className="gr-stage-status">Scheduled</span>
                      </li>
                      <li className="is-open">
                        <span className="gr-stage-ch">
                          <PlatformIcon service="threads" size={15} brand={false} />
                          <span>Threads</span>
                        </span>
                        <span className="gr-stage-time">Wed 09:00</span>
                        <span className="gr-stage-status">Open</span>
                      </li>
                    </ul>
                  </>
                )}

                {stage === 'draft' && (
                  <>
                    <div className="gr-stage-meta">
                      <span className="gr-stage-ch">
                        <PlatformIcon service="threads" size={15} brand={false} />
                        <span>Meridian Travel</span>
                      </span>
                      <span>Threads</span>
                      <span>Wed 09:00</span>
                    </div>
                    <p className="gr-stage-draft">
                      Everyone goes to Lisbon in July. Go in October and the same city has room for
                      you.
                    </p>
                    <p className="gr-stage-foot">85 / 500 UTF-16</p>
                  </>
                )}

                {stage === 'check' && (
                  <>
                    <div className="gr-stage-meta">
                      <span className="gr-stage-ch">
                        <PlatformIcon service="threads" size={15} brand={false} />
                        <span>Meridian Travel</span>
                      </span>
                      <span>Threads</span>
                      <span>Wed 09:00</span>
                    </div>
                    <ul className="gr-stage-checks">
                      <li>
                        <span>Under 500 UTF-16 limit</span>
                        <span className="gr-pass">Pass</span>
                      </li>
                      <li>
                        <span>Account timezone matched</span>
                        <span className="gr-pass">Pass</span>
                      </li>
                      <li>
                        <span>Visual prompt attached</span>
                        <span className="gr-pass">Pass</span>
                      </li>
                    </ul>
                  </>
                )}

                {stage === 'approve' && (
                  <>
                    <div className="gr-stage-meta">
                      <span className="gr-lamp-pill is-wait">
                        <span className="gr-lamp gr-lamp-wait" aria-hidden="true" />
                        Waiting on client link
                      </span>
                      <span>Threads</span>
                      <span>Wed 09:00</span>
                    </div>
                    <p className="gr-stage-draft">
                      Everyone goes to Lisbon in July. Go in October and the same city has room for
                      you.
                    </p>
                    <p className="gr-stage-foot">Approved moves draft to Buffer queue.</p>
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
