'use client'

import { useEffect, useState } from 'react'

/**
 * The curtain.
 *
 * A greenroom is the room you wait in before you go on. Opening the workspace
 * should feel like the curtain going up rather than a page appearing, so two green
 * panels part from the centre, the wordmark holds for a beat, and then it is gone.
 *
 * It plays once per session: a flourish that repeats every time you click "Week"
 * stops being a flourish and becomes a delay.
 */
export default function Curtain() {
  const [mounted, setMounted] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    let seen = false
    try {
      seen = sessionStorage.getItem('gr-curtain') === '1'
    } catch {
      /* no storage: treat it as unseen, the animation is harmless */
    }
    if (seen) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      try {
        sessionStorage.setItem('gr-curtain', '1')
      } catch {
        /* ignore */
      }
      return
    }

    setMounted(true)
    // Paint closed for one frame so the opening is a transition, not a jump.
    const raf = requestAnimationFrame(() => requestAnimationFrame(() => setOpen(true)))
    const done = window.setTimeout(() => {
      try {
        sessionStorage.setItem('gr-curtain', '1')
      } catch {
        /* ignore */
      }
      setMounted(false)
    }, 1500)

    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(done)
    }
  }, [])

  if (!mounted) return null

  const panel: React.CSSProperties = {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: '50.5%',
    background: 'linear-gradient(180deg, #14432F 0%, #0C2E20 100%)',
    transition: 'transform 900ms cubic-bezier(.76,0,.24,1)',
    willChange: 'transform',
  }

  return (
    <div
      aria-hidden
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 200,
        pointerEvents: open ? 'none' : 'auto',
        overflow: 'hidden',
      }}
    >
      <div style={{ ...panel, left: 0, transform: open ? 'translateX(-101%)' : 'translateX(0)' }} />
      <div style={{ ...panel, right: 0, transform: open ? 'translateX(101%)' : 'translateX(0)' }} />

      {/* the seam catches the light as the panels part */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: '50%',
          width: 1,
          background: 'linear-gradient(180deg, transparent, rgba(233,180,76,.55), transparent)',
          transform: 'translateX(-50%)',
          opacity: open ? 0 : 1,
          transition: 'opacity 320ms ease',
        }}
      />

      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'grid',
          placeItems: 'center',
          opacity: open ? 0 : 1,
          transform: open ? 'scale(1.04)' : 'none',
          transition: 'opacity 420ms ease, transform 620ms ease',
        }}
      >
        <div
          style={{
            fontSize: 13,
            letterSpacing: '.34em',
            textTransform: 'uppercase',
            fontWeight: 600,
            color: 'rgba(246,243,236,.72)',
          }}
        >
          Greenroom
        </div>
      </div>
    </div>
  )
}
