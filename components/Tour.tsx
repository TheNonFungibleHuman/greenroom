'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

export type TourStep = {
  id: string
  /** CSS selector for the thing being explained. `null` centres the card. */
  target: string | null
  /**
   * Tried in order when `target` is not on the page. A control that only exists in some
   * states of the screen needs a second address, or the card ends up pointing at nothing.
   */
  fallbacks?: string[]
  title: string
  body: string
  /** Where to put the card when the target exists. */
  side?: 'top' | 'bottom'
  /**
   * Run when the step is shown. Used to put the screen into the state a step is
   * describing — opening the agent panel, for instance — so the tour shows the real
   * thing rather than an outline of a closed door.
   */
  onEnter?: () => void
}

type Rect = { top: number; left: number; width: number; height: number }

/**
 * A tour you watch, not one you operate.
 *
 * The whole screen is covered by a click-blocking layer; the only things above it are the
 * dimming frame and the card. That is deliberate: the point is to explain what the screen
 * does, and a hole you can click through turns an explanation into a treasure hunt. The
 * card is the only interactive element, and only its buttons work.
 *
 * Built here rather than pulled in: the library I wanted (`@hamur/react/tour`) has no
 * release on npm yet, and this is the subset of it the product actually uses.
 */
export default function Tour({
  steps,
  open,
  onClose,
}: {
  steps: TourStep[]
  open: boolean
  onClose: () => void
}) {
  const [index, setIndex] = useState(0)
  const fired = useRef<string | null>(null)
  const [rect, setRect] = useState<Rect | null>(null)

  const step = steps[index]

  const measure = useCallback(() => {
    if (!open || !step) return
    if (!step.target) {
      setRect(null)
      return
    }

    // `text:` finds a control by what it says. Buttons here are written in one place and
    // styled elsewhere, so their labels are the most stable handle they have. Labels are
    // tried as controls first, then as the smallest element that carries the words.
    const resolve = (selector: string): HTMLElement | null => {
      if (!selector.startsWith('text:')) return document.querySelector<HTMLElement>(selector)
      const wanted = selector.slice(5).toLowerCase()
      const starts = (node: Element) => (node.textContent ?? '').trim().toLowerCase().startsWith(wanted)
      return (
        ([...document.querySelectorAll<HTMLElement>('button, a')].find(starts) ?? null) ??
        ([...document.querySelectorAll<HTMLElement>('body *')]
          .filter((node) => starts(node) && node.children.length <= 2)
          .sort((a, b) => (a.textContent ?? '').length - (b.textContent ?? '').length)[0] ?? null)
      )
    }

    let el: HTMLElement | null = null
    for (const selector of [step.target, ...(step.fallbacks ?? [])]) {
      el = resolve(selector)
      if (el) break
    }
    if (!el) {
      // Nothing to point at: centre the card instead of pointing at nothing.
      setRect(null)
      return
    }
    el.scrollIntoView({ block: 'center', behavior: 'smooth' })
    const r = el.getBoundingClientRect()
    setRect({ top: r.top, left: r.left, width: r.width, height: r.height })
  }, [open, step])

  useLayoutEffect(() => {
    measure()
  }, [measure])

  useEffect(() => {
    if (!open) return
    const onResize = () => measure()
    window.addEventListener('resize', onResize)
    window.addEventListener('scroll', onResize, true)
    return () => {
      window.removeEventListener('resize', onResize)
      window.removeEventListener('scroll', onResize, true)
    }
  }, [open, measure])

  useEffect(() => {
    if (!open) return
    setIndex(0)
  }, [open])

  const next = useCallback(() => {
    if (index >= steps.length - 1) {
      onClose()
      return
    }
    setIndex((i) => i + 1)
  }, [index, steps.length, onClose])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight' || e.key === 'Enter') next()
      if (e.key === 'ArrowLeft') setIndex((i) => Math.max(0, i - 1))
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose, next])

  useEffect(() => {
    if (!open) {
      fired.current = null
      return
    }
    const current = steps[index]
    if (!current) return
    // Once per step, even though the caller may rebuild the array on every render.
    const mark = `${index}:${current.id}`
    if (fired.current === mark) return
    fired.current = mark
    current.onEnter?.()
  }, [open, index, steps])

  if (!open || !step) return null

  const pad = 8
  const hole: Rect | null = rect
    ? {
        top: Math.max(0, rect.top - pad),
        left: Math.max(0, rect.left - pad),
        width: rect.width + pad * 2,
        height: rect.height + pad * 2,
      }
    : null

  // Card placement: under the target when there is room, above it otherwise.
  const cardW = Math.min(340, (typeof window !== 'undefined' ? window.innerWidth : 360) - 28)
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800
  const vw = typeof window !== 'undefined' ? window.innerWidth : 400
  const below = hole ? hole.top + hole.height + 14 : 0
  const wantsTop = !!hole && below + 190 > vh
  const cardTop = hole
    ? wantsTop
      ? Math.max(12, hole.top - 14 - 190)
      : Math.min(below, vh - 200)
    : Math.max(12, vh / 2 - 120)
  const cardLeft = hole
    ? Math.min(Math.max(12, hole.left + hole.width / 2 - cardW / 2), vw - cardW - 12)
    : Math.max(12, vw / 2 - cardW / 2)

  return (
    <>
      {/* Swallows every click and keystroke on the page beneath. It carries the dimming
          only when there is nothing to reveal; otherwise the hole draws it, so the
          target is genuinely uncovered rather than merely outlined. */}
      <div
        aria-hidden="true"
        onClick={(e) => {
          e.stopPropagation()
          e.preventDefault()
        }}
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 400,
          background: hole ? 'transparent' : 'rgba(12,16,14,.55)',
          cursor: 'default',
        }}
      />

      {hole && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            top: hole.top,
            left: hole.left,
            width: hole.width,
            height: hole.height,
            borderRadius: 12,
            // The ring first, then a shadow that spreads to the edges of the screen:
            // the element itself stays clear, which is what makes a real hole.
            boxShadow: '0 0 0 2px var(--accent), 0 0 0 9999px rgba(12,16,14,.55)',
            pointerEvents: 'none',
            zIndex: 401,
            transition: 'all 220ms ease',
          }}
        />
      )}

      <div
        role="dialog"
        aria-modal="true"
        aria-label={step.title}
        style={{
          position: 'fixed',
          top: cardTop,
          left: cardLeft,
          width: cardW,
          zIndex: 402,
          background: 'var(--ground)',
          border: '1px solid var(--line)',
          borderRadius: 14,
          padding: '16px 18px',
          boxShadow: '0 18px 50px rgba(0,0,0,.32)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 10.5,
            fontWeight: 700,
            letterSpacing: '.08em',
            textTransform: 'uppercase',
            color: 'var(--ink-subtle)',
            marginBottom: 8,
          }}
        >
          Step {index + 1} of {steps.length}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close the tour"
            style={{
              marginLeft: 'auto',
              border: 0,
              background: 'transparent',
              color: 'var(--ink-subtle)',
              cursor: 'pointer',
              fontSize: 15,
              lineHeight: 1,
              padding: 2,
            }}
          >
            ×
          </button>
        </div>

        <div style={{ fontSize: 15.5, fontWeight: 600, letterSpacing: '-0.01em' }}>{step.title}</div>
        <p style={{ margin: '6px 0 0', fontSize: 13, lineHeight: 1.55, color: 'var(--ink-muted)' }}>
          {step.body}
        </p>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 16 }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              border: 0,
              background: 'transparent',
              color: 'var(--ink-subtle)',
              fontSize: 12,
              cursor: 'pointer',
              padding: '6px 0',
            }}
          >
            Skip
          </button>
          <div style={{ flex: 1 }} />
          {index > 0 && (
            <button
              type="button"
              className="btn-ghost"
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
              style={{ fontSize: 12, padding: '6px 12px' }}
            >
              Back
            </button>
          )}
          <button type="button" className="btn" onClick={next} style={{ fontSize: 12, padding: '6px 14px' }}>
            {index === steps.length - 1 ? 'Done' : 'Next'}
          </button>
        </div>
      </div>
    </>
  )
}
