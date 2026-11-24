'use client'

import { useEffect } from 'react'

export default function ScrollMotion() {
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (reduced.matches) return

    document.documentElement.classList.add('js')
    const targets = [...document.querySelectorAll<HTMLElement>('[data-reveal]')]
    const vh = window.innerHeight || 800

    for (const el of targets) {
      const rect = el.getBoundingClientRect()
      if (rect.top > vh * 0.94) {
        el.dataset.revealState = 'pending'
      } else {
        el.dataset.revealState = 'visible'
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          const node = entry.target as HTMLElement
          node.dataset.revealState = 'visible'
          observer.unobserve(node)
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
    )

    for (const el of targets) {
      if (el.dataset.revealState === 'pending') {
        observer.observe(el)
      }
    }

    const hero = document.querySelector<HTMLElement>('.gr-hero')
    const plate = document.querySelector<HTMLElement>('.gr-hero-plate')
    let rafId = 0

    const updateParallax = () => {
      rafId = 0
      if (!hero || !plate) return
      const rect = hero.getBoundingClientRect()
      if (rect.bottom < 0 || rect.top > window.innerHeight) return
      const progress = Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height)))
      const shift = Math.round(progress * 38 * 10) / 10
      plate.style.setProperty('--hero-shift', `${shift}px`)
    }

    const onScroll = () => {
      if (rafId) return
      rafId = window.requestAnimationFrame(updateParallax)
    }

    updateParallax()
    window.addEventListener('scroll', onScroll, { passive: true })

    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', onScroll)
      if (rafId) window.cancelAnimationFrame(rafId)
    }
  }, [])

  return null
}
