'use client'

import { useEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export default function ScrollMotion() {
  useEffect(() => {
    const mm = gsap.matchMedia()

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // 1. Hero entrance choreography (crisp power3.out)
      const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } })
      heroTl
        .from('.gr-hero-copy > *', {
          y: 18,
          opacity: 0,
          duration: 0.62,
          stagger: 0.07,
          clearProps: 'transform,opacity',
        })
        .from(
          '.gr-hero-visual',
          {
            y: 22,
            scale: 0.975,
            opacity: 0,
            duration: 0.7,
            clearProps: 'transform,opacity',
          },
          '-=0.42'
        )

      // 2. Smooth scrubbed hero backdrop parallax (direct transform, no CSS var recalc)
      gsap.fromTo(
        '.gr-hero-plate',
        { yPercent: 0, scale: 1.06 },
        {
          yPercent: 8,
          scale: 1.06,
          ease: 'none',
          scrollTrigger: {
            trigger: '.gr-hero',
            start: 'top top',
            end: 'bottom top',
            scrub: 0.6,
          },
        }
      )

      // 3. Batched on-scroll reveals for elements below the initial fold
      const vh = window.innerHeight || 800
      const targets = [...document.querySelectorAll<HTMLElement>('[data-reveal]')].filter(
        (el) => el.getBoundingClientRect().top > vh * 0.94
      )

      if (targets.length) {
        gsap.set(targets, {
          opacity: 0,
          y: 22,
          scale: (_i, el: HTMLElement) => (el.hasAttribute('data-reveal-media') ? 0.975 : 1),
        })

        ScrollTrigger.batch(targets, {
          start: 'top 86%',
          once: true,
          interval: 0.08,
          onEnter: (batch) => {
            gsap.to(batch, {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.68,
              stagger: 0.065,
              ease: 'power3.out',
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
