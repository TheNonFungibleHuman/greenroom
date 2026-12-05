'use client'

import { useEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger)

/**
 * Immersive GSAP + Lenis choreography for the Greenroom landing page.
 *
 * - Lenis is the sole smooth-scroll engine, synced to gsap.ticker + ScrollTrigger.update.
 * - Uses gsap.matchMedia() for desktop, mobile, and prefers-reduced-motion.
 * - Under reduced motion, skips Lenis and scrubbed timelines so every section renders
 *   in its crisp final state immediately.
 * - Cleans up all ScrollTriggers, matchMedia contexts, pointer listeners, and Lenis on
 *   unmount so client-side navigation to /signup or /week never leaks scroll locks.
 */
export default function JuiceLandingMotion() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>('.gr-juice-root')
    if (!root) return

    const header = root.querySelector<HTMLElement>('.gr-j-header')
    const onScrollHeader = () => {
      if (!header) return
      header.classList.toggle('is-scrolled', window.scrollY > 12)
    }
    onScrollHeader()
    window.addEventListener('scroll', onScrollHeader, { passive: true })

    let lenis: Lenis | null = null
    let tickerFn: ((time: number) => void) | null = null
    let removePointer: (() => void) | null = null

    const mm = gsap.matchMedia()

    mm.add(
      {
        isDesktop: '(min-width: 900px)',
        isMobile: '(max-width: 899px)',
        reduceMotion: '(prefers-reduced-motion: reduce)',
      },
      (context) => {
        const { isDesktop, reduceMotion } = context.conditions ?? {}

        if (reduceMotion) {
          // Ensure static final state with zero transforms or hidden masks.
          gsap.set(
            '.gr-j-word-inner, [data-j-feature], [data-j-check], [data-j-toast], [data-j-cta-panel]',
            { clearProps: 'all' },
          )
          return
        }

        // 1. Lenis smooth scroll synced to gsap.ticker
        lenis = new Lenis({
          duration: 1.1,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          smoothWheel: true,
        })

        lenis.on('scroll', () => {
          ScrollTrigger.update()
          onScrollHeader()
        })

        tickerFn = (time: number) => {
          lenis?.raf(time * 1000)
        }
        gsap.ticker.add(tickerFn)
        gsap.ticker.lagSmoothing(0)

        // 2. Hero word-by-word masked reveal + aperture un-curtain
        const wordInners = root.querySelectorAll<HTMLElement>('.gr-j-word-inner')
        if (wordInners.length) {
          gsap.from(wordInners, {
            yPercent: 112,
            duration: 0.78,
            ease: 'power3.out',
            stagger: 0.045,
            clearProps: 'transform',
          })
        }

        const heroStage = root.querySelector<HTMLElement>('[data-j-hero-stage]')
        const heroImg = root.querySelector<HTMLElement>('[data-j-hero-img]')
        const heroQueue = root.querySelector<HTMLElement>('[data-j-hero-queue]')
        const heroNotif = root.querySelector<HTMLElement>('[data-j-hero-notif]')

        if (heroStage && heroImg) {
          gsap.fromTo(
            heroStage,
            { clipPath: 'inset(6% 3% 6% 3% round 32px)' },
            {
              clipPath: 'inset(0% 0% 0% 0% round 28px)',
              duration: 1.05,
              ease: 'power3.out',
              clearProps: 'clipPath',
            },
          )

          gsap.fromTo(
            heroImg,
            { scale: 1.12 },
            {
              scale: 1.03,
              duration: 1.15,
              ease: 'power3.out',
            },
          )

          // Multi-plane scrubbed ScrollTrigger depth on Hero
          const heroTl = gsap.timeline({
            scrollTrigger: {
              trigger: heroStage,
              start: 'top 78%',
              end: 'bottom top',
              scrub: true,
            },
          })

          // Painting drifts at 0.18x with subtle zoom
          heroTl.to(
            heroImg,
            {
              yPercent: isDesktop ? 9 : 5,
              scale: 1.08,
              ease: 'none',
            },
            0,
          )

          if (isDesktop && heroQueue) {
            // Buffer Queue card drifts at -0.10x
            heroTl.to(
              heroQueue,
              {
                y: -28,
                ease: 'none',
              },
              0,
            )
          }

          if (isDesktop && heroNotif) {
            // Dark approval notification drifts at -0.24x
            heroTl.to(
              heroNotif,
              {
                y: -64,
                ease: 'none',
              },
              0,
            )
          }

          // Desktop-only restrained pointer depth (±8px, disabled on coarse pointers)
          const hasFinePointer = window.matchMedia('(pointer: fine)').matches
          if (isDesktop && hasFinePointer) {
            const imgX = gsap.quickTo(heroImg, 'x', { duration: 0.65, ease: 'power3.out' })
            const queueX = heroQueue
              ? gsap.quickTo(heroQueue, 'x', { duration: 0.6, ease: 'power3.out' })
              : null
            const notifX = heroNotif
              ? gsap.quickTo(heroNotif, 'x', { duration: 0.55, ease: 'power3.out' })
              : null

            const onPointerMove = (e: PointerEvent) => {
              const rect = heroStage.getBoundingClientRect()
              if (!rect.width) return
              const normX = ((e.clientX - rect.left) / rect.width - 0.5) * 2
              const clamped = Math.max(-1, Math.min(1, normX))
              imgX(clamped * 8)
              queueX?.(clamped * -4)
              notifX?.(clamped * -7)
            }

            const onPointerLeave = () => {
              imgX(0)
              queueX?.(0)
              notifX?.(0)
            }

            heroStage.addEventListener('pointermove', onPointerMove)
            heroStage.addEventListener('pointerleave', onPointerLeave)
            removePointer = () => {
              heroStage.removeEventListener('pointermove', onPointerMove)
              heroStage.removeEventListener('pointerleave', onPointerLeave)
            }
          }
        }

        // 3. Section 2 (#features): staggered ScrollTrigger entrance
        const featureCards = root.querySelectorAll<HTMLElement>('[data-j-feature]')
        if (featureCards.length) {
          gsap.from(featureCards, {
            y: 34,
            autoAlpha: 0,
            scale: 0.97,
            duration: 0.72,
            ease: 'power3.out',
            stagger: 0.09,
            clearProps: 'transform,opacity,visibility',
            scrollTrigger: {
              trigger: '[data-j-features-grid]',
              start: 'top 82%',
              once: true,
            },
          })
        }

        // 4. Section 3 (#buffer): Immersive Buffer Handoff Stage
        const bufferStage = root.querySelector<HTMLElement>('[data-j-buffer-stage]')
        const bufferImg = root.querySelector<HTMLElement>('[data-j-buffer-img]')
        const checks = root.querySelectorAll<HTMLElement>('[data-j-check]')
        const toast = root.querySelector<HTMLElement>('[data-j-toast]')

        if (bufferStage && bufferImg) {
          gsap.fromTo(
            bufferStage,
            { clipPath: 'inset(5% 3% 5% 3% round 28px)' },
            {
              clipPath: 'inset(0% 0% 0% 0% round 22px)',
              ease: 'none',
              scrollTrigger: {
                trigger: bufferStage,
                start: 'top 85%',
                end: 'top 30%',
                scrub: true,
              },
            },
          )

          gsap.fromTo(
            bufferImg,
            { scale: 1.12, yPercent: -5 },
            {
              scale: 1.02,
              yPercent: 6,
              ease: 'none',
              scrollTrigger: {
                trigger: bufferStage,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true,
              },
            },
          )
        }

        const handoffWin = root.querySelector<HTMLElement>('[data-j-handoff-window]')
        if (bufferStage && handoffWin && isDesktop) {
          gsap.fromTo(
            handoffWin,
            { y: 24 },
            {
              y: -18,
              ease: 'none',
              scrollTrigger: {
                trigger: bufferStage,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true,
              },
            },
          )
        }

        if (checks.length) {
          gsap.from(checks, {
            scale: 0.5,
            autoAlpha: 0,
            duration: 0.5,
            ease: 'back.out(1.7)',
            stagger: 0.16,
            clearProps: 'transform,opacity,visibility',
            scrollTrigger: {
              trigger: '[data-j-handoff-window]',
              start: 'top 76%',
              once: true,
            },
          })
        }

        if (toast) {
          gsap.from(toast, {
            y: 18,
            autoAlpha: 0,
            duration: 0.6,
            delay: 0.25,
            ease: 'power3.out',
            clearProps: 'transform,opacity,visibility',
            scrollTrigger: {
              trigger: '[data-j-handoff-window]',
              start: 'top 76%',
              once: true,
            },
          })
        }

        // 5. Section 4 (#why): Scroll-scrubbed curtain reveals + counter-parallax floating cards
        const whyPanels = root.querySelectorAll<HTMLElement>('[data-j-why-media]')
        whyPanels.forEach((panel) => {
          const img = panel.querySelector<HTMLElement>('[data-j-why-img]')
          const card = panel.querySelector<HTMLElement>('[data-j-why-float]')

          gsap.fromTo(
            panel,
            { clipPath: 'inset(10% 0% 0% 0% round 26px)' },
            {
              clipPath: 'inset(0% 0% 0% 0% round 26px)',
              ease: 'none',
              scrollTrigger: {
                trigger: panel,
                start: 'top 88%',
                end: 'top 38%',
                scrub: true,
              },
            },
          )

          if (img) {
            gsap.fromTo(
              img,
              { scale: 1.11, yPercent: -4 },
              {
                scale: 1.01,
                yPercent: 5,
                ease: 'none',
                scrollTrigger: {
                  trigger: panel,
                  start: 'top bottom',
                  end: 'bottom top',
                  scrub: true,
                },
              },
            )
          }

          if (card && isDesktop) {
            gsap.fromTo(
              card,
              { y: 18 },
              {
                y: -18,
                ease: 'none',
                scrollTrigger: {
                  trigger: panel,
                  start: 'top bottom',
                  end: 'bottom top',
                  scrub: true,
                },
              },
            )
          }
        })

        // 6. Section 5 (#get-started): subtle entrance on rounded taupe CTA panel
        const ctaPanel = root.querySelector<HTMLElement>('[data-j-cta-panel]')
        if (ctaPanel) {
          gsap.from(ctaPanel, {
            y: 28,
            autoAlpha: 0,
            duration: 0.72,
            ease: 'power3.out',
            clearProps: 'transform,opacity,visibility',
            scrollTrigger: {
              trigger: ctaPanel,
              start: 'top 85%',
              once: true,
            },
          })
        }

        // Refresh ScrollTrigger after fonts and images settle
        const doRefresh = () => ScrollTrigger.refresh()
        if (document.fonts?.ready) {
          document.fonts.ready.then(doRefresh)
        }
        window.addEventListener('load', doRefresh, { once: true })

        return () => {
          window.removeEventListener('load', doRefresh)
          removePointer?.()
          removePointer = null
          if (tickerFn) {
            gsap.ticker.remove(tickerFn)
            tickerFn = null
          }
          if (lenis) {
            lenis.destroy()
            lenis = null
          }
        }
      },
    )

    return () => {
      window.removeEventListener('scroll', onScrollHeader)
      removePointer?.()
      if (tickerFn) gsap.ticker.remove(tickerFn)
      lenis?.destroy()
      mm.revert()
      ScrollTrigger.getAll().forEach((st) => st.kill())
    }
  }, [])

  return null
}
