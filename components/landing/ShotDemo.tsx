'use client'

import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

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
  { x: -68, y: -56, r: -48, tone: 'accent' },
  { x: -36, y: -76, r: 32, tone: 'ok' },
  { x: -8, y: -86, r: -20, tone: 'wait' },
  { x: 26, y: -78, r: 46, tone: 'accent' },
  { x: 60, y: -54, r: -38, tone: 'ok' },
  { x: 78, y: -22, r: 64, tone: 'wait' },
  { x: -78, y: -18, r: -60, tone: 'ok' },
  { x: -54, y: 18, r: 34, tone: 'wait' },
  { x: 54, y: 20, r: -28, tone: 'accent' },
  { x: 20, y: -48, r: 18, tone: 'ink' },
  { x: -24, y: -44, r: -26, tone: 'ink' },
  { x: 42, y: -34, r: 54, tone: 'wait' },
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
    start: [0.62, 0.46],
    mid: [0.76, 0.57],
    end: [0.84, 0.73],
    typedText: 'Looks great, love the Porto angle.',
    toastText: 'Approved. Moved to Buffer queue.',
    confetti: true,
  },
  preflight: {
    cursorLabel: 'You',
    start: [0.54, 0.54],
    mid: [0.66, 0.66],
    end: [0.8, 0.86],
    toastText: 'Visual attached and sent to review.',
    confetti: false,
  },
  composer: {
    cursorLabel: 'You',
    start: [0.14, 0.18],
    mid: [0.24, 0.28],
    end: [0.91, 0.95],
    typedText: 'Add Porto in October too.',
    toastText: '3 live previews added to the week.',
    confetti: false,
  },
}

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
  const stageRef = useRef<HTMLDivElement>(null)
  const cursorRef = useRef<HTMLDivElement>(null)
  const cursorSvgRef = useRef<SVGSVGElement>(null)
  const typeboxRef = useRef<HTMLDivElement>(null)
  const badgeRef = useRef<HTMLDivElement>(null)
  const rippleRef = useRef<HTMLSpanElement>(null)
  const confettiOriginRef = useRef<HTMLDivElement>(null)
  const toastRef = useRef<HTMLDivElement>(null)

  const [typedText, setTypedText] = useState('')
  const [typingActive, setTypingActive] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    const root = rootRef.current
    const stage = stageRef.current
    if (!root || !stage) return

    const mm = gsap.matchMedia()

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      setMounted(true)

      ScrollTrigger.create({
        trigger: root,
        start: 'top 64%',
        once: true,
        onEnter: () => {
          const w = () => stage.clientWidth || 800
          const h = () => stage.clientHeight || 500
          const cursor = cursorRef.current
          const cursorSvg = cursorSvgRef.current
          const typebox = typeboxRef.current
          const badge = badgeRef.current
          const ripple = rippleRef.current
          const confettiOrigin = confettiOriginRef.current
          const toast = toastRef.current
          if (!cursor) return

          const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })

          // Initial off-rest states set imperatively inside GSAP (never CSS opacity:0 at rest)
          gsap.set(cursor, {
            x: cfg.start[0] * w(),
            y: cfg.start[1] * h(),
            scale: 0.94,
            autoAlpha: 0,
          })
          if (typebox) gsap.set(typebox, { autoAlpha: 0, y: 6, scale: 0.97 })
          if (badge) gsap.set(badge, { autoAlpha: 0, y: 6, scale: 0.95 })
          if (ripple) gsap.set(ripple, { x: cfg.end[0] * w(), y: cfg.end[1] * h(), autoAlpha: 0, scale: 0.6 })
          if (toast) gsap.set(toast, { autoAlpha: 0, y: 12, scale: 0.96 })
          if (confettiOrigin) {
            gsap.set(confettiOrigin, { x: cfg.end[0] * w(), y: cfg.end[1] * h() })
            gsap.set(confettiOrigin.children, { autoAlpha: 0, x: 0, y: 0, scale: 0.9, rotation: 0 })
          }

          // 1. Cursor enters and glides to first target
          tl.addLabel('enter')
            .to(cursor, { autoAlpha: 1, scale: 1, duration: 0.28, ease: 'power2.out' })
            .to(
              cursor,
              {
                x: () => cfg.mid[0] * w(),
                y: () => cfg.mid[1] * h(),
                duration: 0.62,
                ease: 'power3.inOut',
              },
              '<0.06'
            )

          // 2. First action: type comment / compose text or attach visual
          tl.addLabel('act')
          if (cfg.typedText && typebox) {
            const fullText = cfg.typedText
            const proxy = { count: 0 }
            tl.to(typebox, { autoAlpha: 1, y: 0, scale: 1, duration: 0.24 })
              .call(() => setTypingActive(true))
              .to(proxy, {
                count: fullText.length,
                duration: Math.max(0.75, fullText.length * 0.032),
                ease: 'none',
                onUpdate: () => setTypedText(fullText.slice(0, Math.round(proxy.count))),
              })
              .call(() => setTypingActive(false))
            if (badge) {
              tl.to(badge, { autoAlpha: 1, y: 0, scale: 1, duration: 0.3 }, '<0.35')
            }
          } else if (badge && cursorSvg) {
            tl.to(cursorSvg, { scale: 0.85, duration: 0.1, ease: 'power2.in' })
              .to(cursorSvg, { scale: 1, duration: 0.2, ease: 'back.out(2)' })
              .to(badge, { autoAlpha: 1, y: 0, scale: 1, duration: 0.3 }, '<0.04')
          }

          // 3. Glide to primary action button and click
          tl.addLabel('move', '+=0.22')
            .to(cursor, {
              x: () => cfg.end[0] * w(),
              y: () => cfg.end[1] * h(),
              duration: 0.68,
              ease: 'power3.inOut',
            })
            .addLabel('click')

          if (cursorSvg) {
            tl.to(cursorSvg, { scale: 0.84, duration: 0.1, ease: 'power2.in' })
              .to(cursorSvg, { scale: 1, duration: 0.22, ease: 'back.out(2.2)' })
          }

          if (ripple) {
            tl.fromTo(
              ripple,
              { autoAlpha: 0.85, scale: 0.6 },
              { autoAlpha: 0, scale: 2.2, duration: 0.48, ease: 'power2.out' },
              'click+=0.06'
            )
          }

          // 4. Confetti burst (client Approve) + Sonner-smooth toast settle
          if (cfg.confetti && confettiOrigin) {
            const bits = [...confettiOrigin.children]
            tl.fromTo(
              bits,
              { autoAlpha: 1, x: 0, y: 0, scale: 0.9, rotation: 0 },
              {
                autoAlpha: 0,
                x: (i) => CONFETTI[i]?.x ?? 0,
                y: (i) => CONFETTI[i]?.y ?? -40,
                rotation: (i) => CONFETTI[i]?.r ?? 0,
                scale: 0.95,
                duration: 0.95,
                stagger: { each: 0.014, from: 'center' },
                ease: 'power3.out',
              },
              'click+=0.08'
            )
          }

          if (toast) {
            tl.to(
              toast,
              { autoAlpha: 1, y: 0, scale: 1, duration: 0.42, ease: 'power3.out' },
              'click+=0.14'
            )
          }
        },
      })
    })

    return () => {
      mm.revert()
    }
  }, [cfg, kind])

  return (
    <figure
      ref={rootRef}
      className={className}
      data-slot={slot}
      data-kind="product"
      data-reveal=""
      data-reveal-media=""
    >
      <div ref={stageRef} className="gr-demo-stage">
        <img src={src} alt={alt} width={width} height={height} decoding="async" />

        {mounted && (
          <div className="gr-demo-overlay" aria-hidden="true">
            {(kind === 'client' || kind === 'composer') && (
              <div
                ref={typeboxRef}
                className={`gr-demo-typebox ${kind === 'client' ? 'is-client' : 'is-composer'}`}
              >
                <span>{typedText}</span>
                {typingActive && <span className="gr-demo-caret" />}
              </div>
            )}

            {kind === 'composer' && (
              <div ref={badgeRef} className="gr-demo-sync-badge">
                <span className="gr-lamp gr-lamp-ok" />
                <span>LinkedIn, X, Threads synced</span>
              </div>
            )}

            {kind === 'preflight' && (
              <div ref={badgeRef} className="gr-demo-check-pill">
                <span className="gr-lamp gr-lamp-ok" />
                <span>Visual attached</span>
              </div>
            )}

            <span ref={rippleRef} className="gr-demo-ripple" />

            {cfg.confetti && (
              <div ref={confettiOriginRef} className="gr-confetti-origin">
                {CONFETTI.map((piece, idx) => (
                  <span key={idx} className={`gr-confetti-bit is-${piece.tone}`} />
                ))}
              </div>
            )}

            <div ref={toastRef} className="gr-demo-toast">
              <span className="gr-lamp gr-lamp-ok" />
              <span>{cfg.toastText}</span>
            </div>

            <div ref={cursorRef} className="gr-figma-cursor">
              <svg ref={cursorSvgRef} width="18" height="20" viewBox="0 0 18 20" fill="none">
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

      <figcaption className="gr-caption">{caption}</figcaption>
    </figure>
  )
}
