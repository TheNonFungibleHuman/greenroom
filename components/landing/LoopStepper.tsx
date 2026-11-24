'use client'

import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import PlatformIcon from '../PlatformIcon'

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
    summary: 'Use notes or write manually.',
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
  const [stepProgress, setStepProgress] = useState(0)
  const trackRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const desktop = window.matchMedia('(min-width: 961px)')
    let rafId = 0

    const syncFromScroll = () => {
      rafId = 0
      const track = trackRef.current
      if (!track || reduced.matches || !desktop.matches) return

      const rect = track.getBoundingClientRect()
      const scrollable = Math.max(1, track.offsetHeight - window.innerHeight)
      const raw = Math.max(0, Math.min(1, -rect.top / scrollable))
      const scaled = raw * STAGES.length
      const idx = Math.min(STAGES.length - 1, Math.floor(scaled))
      const local = idx === STAGES.length - 1 && raw >= 0.999 ? 1 : scaled - idx

      setStage(STAGES[idx].id)
      setStepProgress(Math.max(0.08, Math.min(1, local)))
    }

    const onScroll = () => {
      if (rafId) return
      rafId = window.requestAnimationFrame(syncFromScroll)
    }

    syncFromScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (rafId) window.cancelAnimationFrame(rafId)
    }
  }, [])

  const selectStage = (id: StageId) => {
    setStage(id)
    const idx = STAGES.findIndex((s) => s.id === id)
    const track = trackRef.current
    const desktop = window.matchMedia('(min-width: 961px)').matches
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (track && desktop && !reduced) {
      const scrollable = Math.max(1, track.offsetHeight - window.innerHeight)
      const trackTop = track.getBoundingClientRect().top + window.scrollY
      const target = trackTop + ((idx + 0.15) / STAGES.length) * scrollable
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

  const activeIdx = STAGES.findIndex((s) => s.id === stage)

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
                const passed = idx < activeIdx
                const fill = passed ? 1 : active ? stepProgress : 0
                return (
                  <li key={item.id} className={`gr-step ${active ? 'is-active' : ''}`}>
                    <span
                      className="gr-step-bar"
                      aria-hidden="true"
                      style={{ transform: `scaleX(${fill})` }}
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
                key={stage}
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
