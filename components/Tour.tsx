'use client'

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'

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
   * describing — opening the assistant panel, for instance — so the tour shows the real
   * thing rather than an outline of a closed door.
   */
  onEnter?: () => void
}

type Rect = { top: number; left: number; width: number; height: number }
type Size = { width: number; height: number }

const VIEWPORT_MARGIN = 12
const CARD_MAX_WIDTH = 360
const SPOTLIGHT_GAP = 14
const SCRIM = 'color-mix(in srgb, var(--ground) 24%, rgba(5, 8, 6, 0.56))'

function isEditableElement(el: Element | null): boolean {
  if (!(el instanceof HTMLElement)) return false
  if (el.isContentEditable) return true
  const tag = el.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'
}

function isInteractiveElement(el: Element | null): boolean {
  if (!(el instanceof HTMLElement)) return false
  return Boolean(
    el.closest(
      'button, a[href], input, textarea, select, [role="button"], [role="link"], [contenteditable="true"], [contenteditable=""]',
    ),
  )
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function isElementVisible(node: HTMLElement): boolean {
  const r = node.getBoundingClientRect()
  return r.width > 0 || r.height > 0
}

function resolveTarget(step: TourStep): HTMLElement | null {
  if (!step.target) return null
  const selectors = [step.target, ...(step.fallbacks ?? [])]

  const resolve = (selector: string): HTMLElement | null => {
    if (!selector.startsWith('text:')) {
      const candidates = document.querySelectorAll<HTMLElement>(selector)
      for (const node of candidates) {
        if (isElementVisible(node)) return node
      }
      return null
    }
    const wanted = selector.slice(5).toLowerCase()
    const starts = (node: Element) => (node.textContent ?? '').trim().toLowerCase().startsWith(wanted)
    return (
      ([...document.querySelectorAll<HTMLElement>('button, a')].find(
        (node) => starts(node) && isElementVisible(node),
      ) ?? null) ??
      ([...document.querySelectorAll<HTMLElement>('body *')]
        .filter((node) => starts(node) && node.children.length <= 2 && isElementVisible(node))
        .sort((a, b) => (a.textContent ?? '').length - (b.textContent ?? '').length)[0] ?? null)
    )
  }

  for (const selector of selectors) {
    const el = resolve(selector)
    if (el) return el
  }
  return null
}

function sameRect(a: Rect | null, b: Rect | null): boolean {
  if (a === b) return true
  if (!a || !b) return false
  return (
    Math.abs(a.top - b.top) < 0.5 &&
    Math.abs(a.left - b.left) < 0.5 &&
    Math.abs(a.width - b.width) < 0.5 &&
    Math.abs(a.height - b.height) < 0.5
  )
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max))
}

/**
 * A non-modal guided tour popover with a spotlight frame.
 *
 * Uses `role="dialog"` with `aria-modal="false"`, remembers and restores invoker focus
 * without hijacking active text inputs on background auto-open, clamps strictly inside
 * the viewport from 390px to 1440px, and lets native buttons handle Enter/Space.
 */
export default function Tour({
  steps,
  open,
  onClose,
  storageKey,
}: {
  steps: TourStep[]
  open: boolean
  onClose: () => void
  storageKey?: string
}) {
  const [index, setIndex] = useState(0)
  const [rect, setRect] = useState<Rect | null>(null)
  const [viewport, setViewport] = useState<Size>({ width: 1200, height: 800 })
  const [cardSize, setCardSize] = useState<Size>({ width: CARD_MAX_WIDTH, height: 220 })
  const [reducedMotion, setReducedMotion] = useState(false)

  const titleId = useId()
  const bodyId = useId()

  const cardRef = useRef<HTMLDivElement>(null)
  const nextBtnRef = useRef<HTMLButtonElement>(null)
  const invokerRef = useRef<HTMLElement | null>(null)
  const wasOpenRef = useRef(false)
  const targetElRef = useRef<HTMLElement | null>(null)
  const firedRef = useRef<string | null>(null)
  const scrolledRef = useRef<string | null>(null)

  const step = steps[index]

  const handleClose = useCallback(() => {
    if (storageKey) {
      try {
        localStorage.setItem(storageKey, '1')
      } catch {
        /* storage may be blocked; the tour still closes */
      }
    }
    onClose()
  }, [onClose, storageKey])

  const next = useCallback(() => {
    if (index >= steps.length - 1) {
      handleClose()
      return
    }
    setIndex((i) => i + 1)
  }, [index, steps.length, handleClose])

  const prev = useCallback(() => {
    setIndex((i) => {
      const targetIndex = Math.max(0, i - 1)
      if (targetIndex === 0) {
        // Back unmounts on step 0; keep keyboard focus inside the tour card.
        requestAnimationFrame(() => {
          if (!cardRef.current?.contains(document.activeElement)) {
            nextBtnRef.current?.focus({ preventScroll: true })
          }
        })
      }
      return targetIndex
    })
  }, [])

  const measure = useCallback(
    (scrollIfNewStep: boolean) => {
      if (!open || !step) return

      setViewport((cur) => {
        const w = window.innerWidth
        const h = window.innerHeight
        return cur.width === w && cur.height === h ? cur : { width: w, height: h }
      })

      const el = resolveTarget(step)
      targetElRef.current = el
      if (!el) {
        setRect((cur) => (cur === null ? cur : null))
        return
      }

      const stepMark = `${index}:${step.id}`
      if (scrollIfNewStep && scrolledRef.current !== stepMark) {
        scrolledRef.current = stepMark
        el.scrollIntoView({
          behavior: prefersReducedMotion() ? 'instant' : 'smooth',
          block: 'nearest',
          inline: 'nearest',
        })
      }

      const r = el.getBoundingClientRect()
      const nextRect: Rect = { top: r.top, left: r.left, width: r.width, height: r.height }
      setRect((cur) => (sameRect(cur, nextRect) ? cur : nextRect))
    },
    [open, step, index],
  )

  useEffect(() => {
    setReducedMotion(prefersReducedMotion())
  }, [])

  // Manage open/close transitions: reset step index, capture invoker, move/restore focus.
  useEffect(() => {
    if (open && !wasOpenRef.current) {
      wasOpenRef.current = true
      setIndex(0)
      firedRef.current = null
      scrolledRef.current = null

      const active = document.activeElement instanceof HTMLElement ? document.activeElement : null
      invokerRef.current = active

      if (!isEditableElement(active)) {
        requestAnimationFrame(() => {
          ;(nextBtnRef.current ?? cardRef.current)?.focus({ preventScroll: true })
        })
      }
      return
    }

    if (!open && wasOpenRef.current) {
      wasOpenRef.current = false
      firedRef.current = null
      scrolledRef.current = null
      targetElRef.current = null

      const invoker = invokerRef.current
      invokerRef.current = null
      if (invoker && invoker.isConnected && invoker !== document.body) {
        invoker.focus({ preventScroll: true })
      }
    }
  }, [open])

  // Fire step.onEnter once per step transition, then measure.
  useEffect(() => {
    if (!open || !step) return
    const mark = `${index}:${step.id}`
    if (firedRef.current !== mark) {
      firedRef.current = mark
      step.onEnter?.()
    }
    const raf = requestAnimationFrame(() => measure(true))
    const settle = window.setTimeout(() => measure(false), 340)
    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(settle)
    }
  }, [open, index, step, measure])

  useLayoutEffect(() => {
    if (!open) return
    measure(true)
    if (cardRef.current) {
      const cr = cardRef.current.getBoundingClientRect()
      if (cr.width > 0 && cr.height > 0) {
        setCardSize((cur) =>
          Math.abs(cur.width - cr.width) < 0.5 && Math.abs(cur.height - cr.height) < 0.5
            ? cur
            : { width: cr.width, height: cr.height },
        )
      }
    }
  }, [open, index, step?.title, step?.body, measure])

  // Recompute spotlight and card geometry on resize, scroll, and layout changes.
  useEffect(() => {
    if (!open) return

    const onReflow = () => measure(false)
    window.addEventListener('resize', onReflow, { passive: true })
    window.addEventListener('scroll', onReflow, { passive: true, capture: true })

    let observer: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        onReflow()
        if (cardRef.current) {
          const cr = cardRef.current.getBoundingClientRect()
          if (cr.width > 0 && cr.height > 0) {
            setCardSize((cur) =>
              Math.abs(cur.width - cr.width) < 0.5 && Math.abs(cur.height - cr.height) < 0.5
                ? cur
                : { width: cr.width, height: cr.height },
            )
          }
        }
      })
      observer.observe(document.documentElement)
      if (cardRef.current) observer.observe(cardRef.current)
      if (targetElRef.current) observer.observe(targetElRef.current)
    }

    return () => {
      window.removeEventListener('resize', onReflow)
      window.removeEventListener('scroll', onReflow, true)
      observer?.disconnect()
    }
  }, [open, index, measure])

  // Keyboard navigation: Esc closes, Arrows step, Enter advances only outside interactive controls.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        handleClose()
        return
      }
      const active = document.activeElement
      if (e.key === 'ArrowRight' && !isEditableElement(active)) {
        e.preventDefault()
        next()
        return
      }
      if (e.key === 'ArrowLeft' && !isEditableElement(active)) {
        e.preventDefault()
        prev()
        return
      }
      if (e.key === 'Enter' && !isInteractiveElement(active)) {
        e.preventDefault()
        next()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, handleClose, next, prev])

  if (!open || !step) return null

  const vw = viewport.width
  const vh = viewport.height
  const pad = 6
  const hole: Rect | null = rect
    ? (() => {
        const left = Math.max(4, rect.left - pad)
        const top = Math.max(4, rect.top - pad)
        const right = Math.min(vw - 4, rect.left + rect.width + pad)
        const bottom = Math.min(vh - 4, rect.top + rect.height + pad)
        const width = Math.max(0, right - left)
        const height = Math.max(0, bottom - top)
        return width > 0 && height > 0 ? { top, left, width, height } : null
      })()
    : null

  const cardMaxW = Math.min(CARD_MAX_WIDTH, Math.max(240, vw - VIEWPORT_MARGIN * 2))
  const cardW = Math.min(cardSize.width || cardMaxW, cardMaxW)
  const cardH = cardSize.height || 220
  const maxLeft = Math.max(VIEWPORT_MARGIN, vw - cardW - VIEWPORT_MARGIN)
  const maxTop = Math.max(VIEWPORT_MARGIN, vh - cardH - VIEWPORT_MARGIN)

  let cardTop: number
  let cardLeft: number

  if (!hole) {
    cardLeft = clamp((vw - cardW) / 2, VIEWPORT_MARGIN, maxLeft)
    cardTop = clamp((vh - cardH) / 2, VIEWPORT_MARGIN, maxTop)
  } else {
    const spaceBelow = vh - (hole.top + hole.height + SPOTLIGHT_GAP) - VIEWPORT_MARGIN
    const spaceAbove = hole.top - SPOTLIGHT_GAP - VIEWPORT_MARGIN
    const spaceRight = vw - (hole.left + hole.width + SPOTLIGHT_GAP) - VIEWPORT_MARGIN
    const spaceLeft = hole.left - SPOTLIGHT_GAP - VIEWPORT_MARGIN

    const centeredLeft = clamp(hole.left + hole.width / 2 - cardW / 2, VIEWPORT_MARGIN, maxLeft)
    const centeredTop = clamp(hole.top + hole.height / 2 - cardH / 2, VIEWPORT_MARGIN, maxTop)

    if (step.side === 'top' && spaceAbove >= cardH) {
      cardTop = hole.top - SPOTLIGHT_GAP - cardH
      cardLeft = centeredLeft
    } else if (step.side === 'bottom' && spaceBelow >= cardH) {
      cardTop = hole.top + hole.height + SPOTLIGHT_GAP
      cardLeft = centeredLeft
    } else if (spaceBelow >= cardH) {
      cardTop = hole.top + hole.height + SPOTLIGHT_GAP
      cardLeft = centeredLeft
    } else if (spaceAbove >= cardH) {
      cardTop = hole.top - SPOTLIGHT_GAP - cardH
      cardLeft = centeredLeft
    } else if (spaceRight >= cardW) {
      cardLeft = hole.left + hole.width + SPOTLIGHT_GAP
      cardTop = centeredTop
    } else if (spaceLeft >= cardW) {
      cardLeft = hole.left - SPOTLIGHT_GAP - cardW
      cardTop = centeredTop
    } else {
      cardTop =
        spaceBelow >= spaceAbove
          ? hole.top + hole.height + SPOTLIGHT_GAP
          : hole.top - SPOTLIGHT_GAP - cardH
      cardLeft = centeredLeft
    }

    cardLeft = clamp(cardLeft, VIEWPORT_MARGIN, maxLeft)
    cardTop = clamp(cardTop, VIEWPORT_MARGIN, maxTop)
  }

  return (
    <>
      <div
        aria-hidden="true"
        onClick={handleClose}
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 400,
          background: hole ? 'transparent' : SCRIM,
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
            borderRadius: 'var(--gr-r-card)',
            boxShadow: `0 0 0 2px var(--lamp-wait), 0 0 0 9999px ${SCRIM}`,
            pointerEvents: 'none',
            zIndex: 401,
            transition: reducedMotion
              ? 'none'
              : 'top 200ms var(--gr-ease), left 200ms var(--gr-ease), width 200ms var(--gr-ease), height 200ms var(--gr-ease)',
          }}
        />
      )}

      <div
        ref={cardRef}
        role="dialog"
        aria-modal="false"
        aria-labelledby={titleId}
        aria-describedby={bodyId}
        tabIndex={-1}
        style={{
          position: 'fixed',
          top: cardTop,
          left: cardLeft,
          width: 'min(360px, calc(100vw - 24px))',
          maxWidth: 'min(360px, calc(100vw - 24px))',
          zIndex: 402,
          background: 'var(--solid)',
          color: 'var(--ink)',
          borderRadius: 'var(--gr-r-card)',
          padding: '18px 20px',
          boxShadow: 'inset 0 0 0 1px var(--line-2), var(--gr-float-shadow, 0 24px 60px rgba(0, 0, 0, 0.42))',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            marginBottom: 8,
          }}
        >
          <span
            className="lamp lamp-wait"
            aria-hidden="true"
            style={{ width: 7, height: 7 }}
          />
          <span
            style={{
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              fontVariantNumeric: 'tabular-nums',
              color: 'var(--ink-subtle)',
            }}
          >
            Step {index + 1} of {steps.length}
          </span>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close tour"
            style={{
              marginLeft: 'auto',
              display: 'inline-grid',
              placeItems: 'center',
              minWidth: 28,
              minHeight: 28,
              padding: 0,
              border: 0,
              borderRadius: 'var(--gr-r-ctl)',
              background: 'transparent',
              color: 'var(--ink-subtle)',
              fontSize: 16,
              lineHeight: 1,
            }}
          >
            ×
          </button>
        </div>

        <div
          aria-hidden="true"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            marginBottom: 12,
          }}
        >
          {steps.map((s, i) => {
            const active = i === index
            const done = i < index
            return (
              <span
                key={s.id}
                style={{
                  height: 4,
                  width: active ? 18 : 6,
                  borderRadius: 'var(--gr-r-pill)',
                  background: active ? 'var(--lamp-wait)' : done ? 'var(--ok)' : 'var(--line-2)',
                  transition: reducedMotion
                    ? 'none'
                    : 'width 180ms var(--gr-ease), background-color 180ms var(--gr-ease)',
                }}
              />
            )
          })}
        </div>

        <h2
          id={titleId}
          style={{
            margin: 0,
            fontSize: 15.5,
            fontWeight: 600,
            letterSpacing: '-0.02em',
            lineHeight: 1.3,
            color: 'var(--ink)',
          }}
        >
          {step.title}
        </h2>
        <p
          id={bodyId}
          style={{
            margin: '6px 0 0',
            fontSize: 13.5,
            lineHeight: 1.55,
            color: 'var(--ink-muted)',
          }}
        >
          {step.body}
        </p>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 16 }}>
          <button
            type="button"
            className="btn-ghost"
            onClick={handleClose}
            style={{
              fontSize: 12.5,
              padding: '6px 11px',
              minHeight: 32,
              color: 'var(--ink-muted)',
            }}
          >
            Skip
          </button>
          <div style={{ flex: 1 }} />
          {index > 0 && (
            <button
              type="button"
              className="btn-ghost"
              onClick={prev}
              style={{
                fontSize: 12.5,
                padding: '6px 12px',
                minHeight: 32,
              }}
            >
              Back
            </button>
          )}
          <button
            ref={nextBtnRef}
            type="button"
            className="btn"
            onClick={next}
            style={{
              fontSize: 12.5,
              padding: '6px 14px',
              minHeight: 32,
            }}
          >
            {index === steps.length - 1 ? 'Done' : 'Next'}
          </button>
        </div>
      </div>
    </>
  )
}
