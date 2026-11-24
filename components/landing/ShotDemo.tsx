'use client'

import { useEffect, useRef, useState } from 'react'

type DemoKind = 'client' | 'preflight' | 'composer'

interface ShotDemoProps {
  kind: DemoKind
  slot: string
  src: string
  alt: string
  width: number
  height: number
  caption: string
  className?: string
}

const CONFETTI = [
  { x: -64, y: -54, r: -42, tone: 'accent' },
  { x: -34, y: -72, r: 28, tone: 'ok' },
  { x: -8, y: -80, r: -18, tone: 'wait' },
  { x: 24, y: -74, r: 44, tone: 'accent' },
  { x: 58, y: -52, r: -35, tone: 'ok' },
  { x: 74, y: -20, r: 62, tone: 'wait' },
  { x: -74, y: -18, r: -58, tone: 'ok' },
  { x: -52, y: 16, r: 30, tone: 'wait' },
  { x: 52, y: 18, r: -26, tone: 'accent' },
  { x: 18, y: -44, r: 16, tone: 'ink' },
  { x: -22, y: -40, r: -24, tone: 'ink' },
  { x: 40, y: -32, r: 52, tone: 'wait' },
] as const

const CONFIG: Record<
  DemoKind,
  {
    cursorLabel: string
    start: [number, number]
    mid: [number, number]
    end: [number, number]
    typedText?: string
    toastText: string
    confetti: boolean
  }
> = {
  client: {
    cursorLabel: 'Dana',
    start: [64, 48],
    mid: [76, 57],
    end: [84, 73],
    typedText: 'Looks great, love the Porto angle.',
    toastText: 'Approved. Moved to Buffer queue.',
    confetti: true,
  },
  preflight: {
    cursorLabel: 'You',
    start: [56, 56],
    mid: [66, 66],
    end: [80, 86],
    toastText: 'Visual attached and sent to review.',
    confetti: false,
  },
  composer: {
    cursorLabel: 'You',
    start: [14, 18],
    mid: [24, 28],
    end: [91, 95],
    typedText: 'Add Porto in October too.',
    toastText: '3 live previews added to the week.',
    confetti: false,
  },
}

type Phase = 'idle' | 'move-1' | 'act-1' | 'move-2' | 'click' | 'done'

export default function ShotDemo({
  kind,
  slot,
  src,
  alt,
  width,
  height,
  caption,
  className = 'gr-craft-frame',
}: ShotDemoProps) {
  const cfg = CONFIG[kind]
  const rootRef = useRef<HTMLElement>(null)
  const hasAutoPlayed = useRef(false)
  const timersRef = useRef<number[]>([])
  const [phase, setPhase] = useState<Phase>('idle')
  const [typedCount, setTypedCount] = useState(0)
  const [runId, setRunId] = useState(0)

  const clearTimers = () => {
    for (const id of timersRef.current) window.clearTimeout(id)
    timersRef.current = []
  }

  const startSequence = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    clearTimers()
    setRunId((n) => n + 1)
    setTypedCount(0)
    setPhase('move-1')

    const queue = (fn: () => void, ms: number) => {
      const id = window.setTimeout(fn, ms)
      timersRef.current.push(id)
    }

    const text = cfg.typedText || ''
    queue(() => {
      setPhase('act-1')
      if (text) {
        for (let i = 1; i <= text.length; i++) {
          queue(() => setTypedCount(i), i * 36)
        }
      }
    }, 650)

    const afterAct = 650 + (text ? text.length * 36 + 380 : 750)
    queue(() => setPhase('move-2'), afterAct)
    queue(() => setPhase('click'), afterAct + 680)
    queue(() => setPhase('done'), afterAct + 1020)
  }

  useEffect(() => {
    const node = rootRef.current
    if (!node) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (reduced.matches) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (!hasAutoPlayed.current && entries.some((e) => e.isIntersecting)) {
          hasAutoPlayed.current = true
          startSequence()
          observer.disconnect()
        }
      },
      { threshold: 0.4 }
    )
    observer.observe(node)
    return () => {
      observer.disconnect()
      clearTimers()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind])

  const pos =
    phase === 'move-1' || phase === 'idle'
      ? cfg.start
      : phase === 'act-1'
        ? cfg.mid
        : cfg.end

  const active = phase !== 'idle'
  const showTyping =
    (kind === 'client' || kind === 'composer') &&
    (phase === 'act-1' || phase === 'move-2' || phase === 'click' || phase === 'done')
  const showVisualChecked =
    kind === 'preflight' &&
    (phase === 'act-1' || phase === 'move-2' || phase === 'click' || phase === 'done')
  const showSyncPulse =
    kind === 'composer' &&
    (phase === 'act-1' || phase === 'move-2' || phase === 'click' || phase === 'done')
  const showClick = phase === 'click'
  const showDone = phase === 'done'

  return (
    <figure
      ref={rootRef}
      className={className}
      data-slot={slot}
      data-kind="product"
      data-reveal=""
      data-reveal-media=""
    >
      <div className="gr-demo-stage">
        <img
          src={src}
          alt={alt}
          width={width}
          height={height}
          decoding="async"
        />

        {active && (
          <div key={runId} className="gr-demo-overlay" aria-hidden="true">
            {kind === 'client' && showTyping && (
              <div className="gr-demo-typebox is-client">
                <span>{(cfg.typedText || '').slice(0, typedCount)}</span>
                {phase === 'act-1' && <span className="gr-demo-caret" />}
              </div>
            )}

            {kind === 'composer' && showTyping && (
              <div className="gr-demo-typebox is-composer">
                <span>{(cfg.typedText || '').slice(0, typedCount)}</span>
                {phase === 'act-1' && <span className="gr-demo-caret" />}
              </div>
            )}

            {kind === 'composer' && showSyncPulse && (
              <div className="gr-demo-sync-badge">
                <span className="gr-lamp gr-lamp-ok" />
                <span>LinkedIn, X, Threads synced</span>
              </div>
            )}

            {kind === 'preflight' && showVisualChecked && (
              <div className="gr-demo-check-pill">
                <span className="gr-lamp gr-lamp-ok" />
                <span>Visual attached</span>
              </div>
            )}

            {showClick && (
              <div
                className="gr-confetti-origin"
                style={{
                  transform: `translate3d(${cfg.end[0]}cqw, ${cfg.end[1]}cqh, 0)`,
                }}
              >
                <span className="gr-demo-ripple" />
              </div>
            )}

            {cfg.confetti && showDone && (
              <div
                className="gr-confetti-origin"
                style={{
                  transform: `translate3d(${cfg.end[0]}cqw, ${cfg.end[1]}cqh, 0)`,
                }}
              >
                {CONFETTI.map((piece, idx) => (
                  <span
                    key={idx}
                    className={`gr-confetti-bit is-${piece.tone}`}
                    style={
                      {
                        '--cx': `${piece.x}px`,
                        '--cy': `${piece.y}px`,
                        '--cr': `${piece.r}deg`,
                      } as React.CSSProperties
                    }
                  />
                ))}
              </div>
            )}

            {showDone && (
              <div className="gr-demo-toast">
                <span className="gr-lamp gr-lamp-ok" />
                <span>{cfg.toastText}</span>
              </div>
            )}

            <div
              className={`gr-figma-cursor ${showClick ? 'is-clicking' : ''}`}
              style={{
                transform: `translate3d(${pos[0]}cqw, ${pos[1]}cqh, 0)`,
              }}
            >
              <svg width="18" height="20" viewBox="0 0 18 20" fill="none">
                <path
                  d="M1.5 1.5L15.5 8.5L9.2 10.6L6.6 17.5L1.5 1.5Z"
                  fill="currentColor"
                  stroke="var(--ground)"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="gr-figma-tag">{cfg.cursorLabel}</span>
            </div>
          </div>
        )}
      </div>

      <figcaption className="gr-caption gr-caption-bar">
        <span>{caption}</span>
        <button
          type="button"
          className="gr-replay-btn"
          onClick={startSequence}
          aria-label={`Replay ${kind} demo animation`}
        >
          Replay
        </button>
      </figcaption>
    </figure>
  )
}
