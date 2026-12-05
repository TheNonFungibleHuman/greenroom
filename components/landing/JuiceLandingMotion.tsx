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
 * - Features signature scroll-driven scale-morph choreography (small <-> expansive cinema
 *   canvas on scroll) across all four painterly stages, paired with inverse artwork zoom
 *   and multi-plane depth parallax on floating UI cards.
 * - Cleans up Lenis, ScrollTriggers, and root `lenis*` classes on unmount so navigating
 *   to /signup, /who, /reading, or /week never leaks scroll locks.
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

    const cleanLenisClasses = () => {
      document.documentElement.classList.remove(
        'lenis',
        'lenis-smooth',
        'lenis-scrolling',
        'lenis-stopped',
      )
    }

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
          gsap.set(
            '.gr-j-word-inner, [data-j-hero-stage], [data-j-buffer-stage], [data-j-why-media], [data-j-feature], [data-j-check], [data-j-toast], [data-j-cta-panel]',
            { clearProps: 'all' },
          )
          return
        }

        // 1. Lenis smooth scroll synced to gsap.ticker
        lenis = new Lenis({
          duration: 1.05,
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

        // 2. Hero word-by-word masked reveal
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
          // Signature Hero Scroll-Morph: starts compact/framed (0.86, 36px radius),
          // expands dramatically to an immersive wide canvas (1.05, 14px radius) as you
          // scroll into it, then gracefully morphs back down (0.91, 32px radius) as you leave.
          gsap.set(heroStage, {
            scale: isDesktop ? 0.86 : 0.94,
            borderRadius: isDesktop ? 36 : 26,
          })
          gsap.set(heroImg, { scale: 1.18 })

          const heroMorphTl = gsap.timeline({
            scrollTrigger: {
              trigger: heroStage,
              start: 'top 90%',
              end: 'bottom 15%',
              scrub: 0.6,
            },
          })

          // Phase A (0 -> 0.48): Small framed card morphs into expansive wide cinema stage
          heroMorphTl
            .to(
              heroStage,
              {
                scale: isDesktop ? 1.05 : 1.0,
                borderRadius: isDesktop ? 14 : 18,
                ease: 'power2.out',
                duration: 0.48,
              },
              0,
            )
            .to(
              heroImg,
              {
                scale: 1.03,
                yPercent: isDesktop ? 4 : 2,
                ease: 'power2.out',
                duration: 0.48,
              },
              0,
            )

          // Phase B (0.58 -> 1.0): Expansive canvas morphs gently back to framed scale on exit
          heroMorphTl
            .to(
              heroStage,
              {
                scale: isDesktop ? 0.91 : 0.96,
                borderRadius: isDesktop ? 32 : 24,
                ease: 'power2.inOut',
                duration: 0.42,
              },
              0.58,
            )
            .to(
              heroImg,
              {
                scale: 1.1,
                yPercent: isDesktop ? 9 : 5,
                ease: 'none',
                duration: 0.42,
              },
              0.58,
            )

          if (isDesktop && heroQueue) {
            heroMorphTl.fromTo(
              heroQueue,
              { y: 18 },
              { y: -26, ease: 'none', duration: 1 },
              0,
            )
          }

          if (isDesktop && heroNotif) {
            heroMorphTl.fromTo(
              heroNotif,
              { y: 34 },
              { y: -44, ease: 'none', duration: 1 },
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
            scale: 0.96,
            duration: 0.72,
            ease: 'power3.out',
            stagger: 0.09,
            clearProps: 'transform,opacity,visibility',
            scrollTrigger: {
              trigger: '[data-j-features-grid]',
              start: 'top 84%',
              once: true,
            },
          })
        }

        // 4. Section 3 (#buffer): Small -> Big -> Settled Scroll-Morph Stage
        const bufferStage = root.querySelector<HTMLElement>('[data-j-buffer-stage]')
        const bufferImg = root.querySelector<HTMLElement>('[data-j-buffer-img]')
        const handoffWin = root.querySelector<HTMLElement>('[data-j-handoff-window]')
        const checks = root.querySelectorAll<HTMLElement>('[data-j-check]')
        const toast = root.querySelector<HTMLElement>('[data-j-toast]')

        if (bufferStage && bufferImg) {
          gsap.set(bufferStage, {
            scale: isDesktop ? 0.82 : 0.92,
            borderRadius: isDesktop ? 38 : 26,
          })
          gsap.set(bufferImg, { scale: 1.2, yPercent: -5 })

          const bufferTl = gsap.timeline({
            scrollTrigger: {
              trigger: bufferStage,
              start: 'top 95%',
              end: 'bottom 10%',
              scrub: 0.6,
            },
          })

          // Morph small -> expansive big
          bufferTl
            .to(
              bufferStage,
              {
                scale: isDesktop ? 1.04 : 1.0,
                borderRadius: isDesktop ? 16 : 20,
                ease: 'power2.out',
                duration: 0.48,
              },
              0,
            )
            .to(
              bufferImg,
              {
                scale: 1.02,
                yPercent: 2,
                ease: 'power2.out',
                duration: 0.48,
              },
              0,
            )
            // Gently settle back down as you leave
            .to(
              bufferStage,
              {
                scale: isDesktop ? 0.92 : 0.96,
                borderRadius: isDesktop ? 30 : 24,
                ease: 'power2.inOut',
                duration: 0.4,
              },
              0.6,
            )
            .to(
              bufferImg,
              {
                scale: 1.09,
                yPercent: 7,
                ease: 'none',
                duration: 0.4,
              },
              0.6,
            )

          if (handoffWin && isDesktop) {
            bufferTl.fromTo(
              handoffWin,
              { y: 26, scale: 0.95 },
              { y: -18, scale: 1, ease: 'none', duration: 1 },
              0,
            )
          }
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
              start: 'top 78%',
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
              start: 'top 78%',
              once: true,
            },
          })
        }

        // 5. Section 4 (#why): Small -> Full-Scale Morph + Inverse Artwork Zoom
        const whyPanels = root.querySelectorAll<HTMLElement>('[data-j-why-media]')
        whyPanels.forEach((panel) => {
          const img = panel.querySelector<HTMLElement>('[data-j-why-img]')
          const card = panel.querySelector<HTMLElement>('[data-j-why-float]')

          gsap.set(panel, {
            scale: isDesktop ? 0.84 : 0.93,
            borderRadius: isDesktop ? 36 : 26,
          })

          const whyTl = gsap.timeline({
            scrollTrigger: {
              trigger: panel,
              start: 'top 95%',
              end: 'bottom 15%',
              scrub: 0.6,
            },
          })

          whyTl
            .to(
              panel,
              {
                scale: 1.0,
                borderRadius: 22,
                ease: 'power2.out',
                duration: 0.5,
              },
              0,
            )
            .to(
              panel,
              {
                scale: isDesktop ? 0.93 : 0.97,
                borderRadius: 28,
                ease: 'power2.inOut',
                duration: 0.38,
              },
              0.62,
            )

          if (img) {
            whyTl.fromTo(
              img,
              { scale: 1.2, yPercent: -5 },
              { scale: 1.02, yPercent: 5, ease: 'none', duration: 1 },
              0,
            )
          }

          if (card && isDesktop) {
            whyTl.fromTo(
              card,
              { y: 20 },
              { y: -14, ease: 'none', duration: 1 },
              0,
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
              start: 'top 86%',
              once: true,
            },
          })
        }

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
          cleanLenisClasses()
        }
      },
    )

    return () => {
      window.removeEventListener('scroll', onScrollHeader)
      removePointer?.()
      if (tickerFn) gsap.ticker.remove(tickerFn)
      lenis?.destroy()
      cleanLenisClasses()
      mm.revert()
      ScrollTrigger.getAll().forEach((st) => st.kill())
    }
  }, [])

  return null
}
