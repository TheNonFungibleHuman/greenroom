'use client'

import { useEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { readBrand } from '@/lib/client-store'

gsap.registerPlugin(ScrollTrigger)

/**
 * Evaluates Gestalt's cubic-bezier(0.3, 0.7, 0.2, 1) curve so GSAP entrances
 * share the exact fast-out, soft-land cadence used across CSS transitions.
 */
function gestaltEase(t: number): number {
  if (t <= 0) return 0
  if (t >= 1) return 1
  // Solve x(u) = t with Newton-Raphson (P1x=0.3, P2x=0.2; P1y=0.7, P2y=1.0).
  let u = t
  for (let i = 0; i < 6; i++) {
    const inv = 1 - u
    const x = 3 * inv * inv * u * 0.3 + 3 * inv * u * u * 0.2 + u * u * u
    const dx = 3 * inv * inv * 0.3 + 6 * inv * u * (0.2 - 0.3) + 3 * u * u * (1 - 0.2)
    if (Math.abs(dx) < 1e-6) break
    u = Math.max(0, Math.min(1, u - (x - t) / dx))
  }
  const inv = 1 - u
  return 3 * inv * inv * u * 0.7 + 3 * inv * u * u * 1 + u * u * u
}

export default function ScrollMotion() {
  useEffect(() => {
    const cached = readBrand()
    if (cached?.mode === 'real') {
      window.location.replace('/week')
      return
    }
    const mm = gsap.matchMedia()

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // Hero entrance: gentle vertical settle from rest-visible DOM so slow hydration never hides copy.
      const heroTl = gsap.timeline({ defaults: { ease: gestaltEase } })
      heroTl
        .from('.gr-hero-copy > *', {
          y: 14,
          duration: 0.48,
          stagger: 0.06,
          clearProps: 'transform',
        })
        .from(
          '.gr-hero-visual',
          {
            y: 16,
            scale: 0.985,
            duration: 0.56,
            clearProps: 'transform',
          },
          '-=0.34',
        )

      // Smooth scrubbed hero backdrop parallax.
      gsap.fromTo(
        '.gr-hero-plate',
        { yPercent: 0, scale: 1.05 },
        {
          yPercent: 7,
          scale: 1.05,
          ease: 'none',
          scrollTrigger: {
            trigger: '.gr-hero',
            start: 'top top',
            end: 'bottom top',
            scrub: 0.6,
          },
        },
      )

      // Batched reveals for elements strictly below the initial fold.
      const vh = window.innerHeight || 800
      const targets = [...document.querySelectorAll<HTMLElement>('[data-reveal]')].filter(
        (el) => el.getBoundingClientRect().top > vh * 0.95,
      )

      if (targets.length) {
        gsap.set(targets, {
          opacity: 0,
          y: 18,
          scale: (_i, el: HTMLElement) => (el.hasAttribute('data-reveal-media') ? 0.985 : 1),
        })

        ScrollTrigger.batch(targets, {
          start: 'top 88%',
          once: true,
          interval: 0.08,
          onEnter: (batch) => {
            gsap.to(batch, {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.54,
              stagger: 0.055,
              ease: gestaltEase,
              overwrite: 'auto',
              clearProps: 'transform,opacity',
            })
          },
        })
      }

      if (document.fonts?.ready) {
        document.fonts.ready.then(() => ScrollTrigger.refresh())
      }
    })

    return () => {
      mm.revert()
    }
  }, [])

  return null
}
