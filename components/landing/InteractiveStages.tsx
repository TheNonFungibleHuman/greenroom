'use client'

import { useRef, useState } from 'react'
import gsap from 'gsap'

/**
 * Interactive Hero Painterly Stage (`public/landing/scene-0.jpg`).
 * Clicking Approve flips the floating Buffer Queue status pill from amber
 * "In review" to green "Scheduled", updates the notification copy, and lifts
 * the scene with a crisp GSAP micro-transition.
 */
export function HeroPainterlyStage() {
  const [approved, setApproved] = useState(false)
  const queueRef = useRef<HTMLDivElement>(null)
  const imgRef = useRef<HTMLImageElement>(null)
  const notifRef = useRef<HTMLDivElement>(null)
  const statusRef = useRef<HTMLSpanElement>(null)

  function runMicroTransition(nextApproved: boolean) {
    setApproved(nextApproved)
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) return

    if (statusRef.current) {
      gsap.fromTo(
        statusRef.current,
        { scale: 0.9, opacity: 0.6 },
        { scale: 1, opacity: 1, duration: 0.32, ease: 'back.out(1.8)' },
      )
    }
    if (queueRef.current) {
      gsap.fromTo(
        queueRef.current,
        { y: nextApproved ? -4 : 3 },
        { y: 0, duration: 0.38, ease: 'power2.out' },
      )
    }
    if (imgRef.current) {
      gsap.to(imgRef.current, {
        scale: nextApproved ? 1.065 : 1.03,
        duration: 0.7,
        ease: 'power2.out',
      })
    }
    if (notifRef.current) {
      gsap.fromTo(
        notifRef.current,
        { scale: 0.98 },
        { scale: 1, duration: 0.3, ease: 'power2.out' },
      )
    }
  }

  return (
    <div className="gr-j-hero-stage-wrap">
      <div
        className={`gr-j-hero-stage${approved ? ' is-approved' : ''}`}
        data-j-hero-stage=""
      >
        <img
          src="/landing/scene-0.jpg"
          alt="Painterly meadow scene with a figure holding a bright folder"
          width={1264}
          height={755}
          ref={imgRef}
          className="gr-j-hero-painting"
          data-j-hero-img=""
          fetchPriority="high"
          decoding="async"
        />
        <div className="gr-j-hero-luminous" aria-hidden="true" />

        {/* Floating Buffer Queue card in the pale upper sky */}
        <div ref={queueRef} className="gr-j-queue-card" data-j-hero-queue="">
          <div className="gr-j-queue-bar">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="gr-j-dots" aria-hidden="true">
                <span className="gr-j-dot gr-j-dot-red" />
                <span className="gr-j-dot gr-j-dot-amber" />
                <span className="gr-j-dot gr-j-dot-green" />
              </span>
              <span className="gr-j-queue-label">Buffer Queue</span>
            </div>
            <span
              ref={statusRef}
              className={`gr-j-status-pill ${approved ? 'is-scheduled' : 'is-review'}`}
              role="status"
              aria-live="polite"
            >
              <span
                className={`gr-j-dot ${approved ? 'gr-j-dot-green' : 'gr-j-dot-amber'}`}
                aria-hidden="true"
              />
              {approved ? 'Scheduled' : 'In review'}
            </span>
          </div>

          <div className="gr-j-queue-rows">
            <div className="gr-j-queue-row">
              <div className="gr-j-queue-post">
                <span className="gr-j-queue-post-title">
                  Autumn studio open house — behind the scenes
                </span>
                <span className="gr-j-queue-post-meta gr-j-num">
                  LinkedIn · Tue, 10:00 AM
                </span>
              </div>
              <span className="gr-j-queue-badge">{approved ? 'Queued' : 'Draft'}</span>
            </div>

            <div className="gr-j-queue-row">
              <div className="gr-j-queue-post">
                <span className="gr-j-queue-post-title">
                  Three notes from our latest client brand sprint
                </span>
                <span className="gr-j-queue-post-meta gr-j-num">
                  Threads · Thu, 2:30 PM
                </span>
              </div>
              <span className="gr-j-queue-badge">{approved ? 'Queued' : 'Draft'}</span>
            </div>
          </div>
        </div>

        {/* Floating dark Client Approval Notification card (lower-right near figure) */}
        <div ref={notifRef} className="gr-j-notif-card" data-j-hero-notif="">
          <div className="gr-j-notif-head">
            <div className="gr-j-notif-sender">
              <span className="gr-j-notif-icon-wrap" aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                </svg>
              </span>
              <span>Dana · Meridian Travel</span>
            </div>
            <span className="gr-j-notif-time gr-j-num">
              {approved ? 'Just now' : '2 posts'}
            </span>
          </div>

          <p className="gr-j-notif-body">
            {approved
              ? 'Approved and handed straight to Buffer. Both posts are locked into this week’s queue.'
              : '“Both drafts sound just like us. Ready to approve and send to Buffer whenever you are.”'}
          </p>

          <div className="gr-j-notif-actions">
            <button
              type="button"
              id="hero-approve-btn"
              className="gr-j-notif-btn-approve"
              onClick={() => runMicroTransition(true)}
              aria-pressed={approved}
            >
              {approved ? 'Approved ✓' : 'Approve'}
            </button>
            <button
              type="button"
              className="gr-j-notif-btn-reset"
              onClick={() => runMicroTransition(false)}
              disabled={!approved}
            >
              Reset
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * Floating "Single review link" card over scene-2.jpg with working Copy link -> Copied! toggle.
 */
export function WhyShareLinkCard() {
  const [copied, setCopied] = useState(false)
  const linkText = 'greenroom.app/r/meridian-week-42'

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(`https://${linkText}`)
    } catch {
      /* clipboard may be restricted in sandboxed contexts; state still confirms */
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 2200)
  }

  return (
    <div className="gr-j-why-float" data-j-why-float="">
      <div className="gr-j-why-float-head">
        <span className="gr-j-why-float-title">Single review link</span>
        <span className="gr-j-status-pill is-scheduled">
          <span className="gr-j-dot gr-j-dot-green" aria-hidden="true" />
          No login
        </span>
      </div>
      <div className="gr-j-link-box">
        <span className="gr-j-link-url">{linkText}</span>
        <button
          type="button"
          className={`gr-j-copy-btn${copied ? ' is-copied' : ''}`}
          onClick={handleCopy}
          aria-live="polite"
        >
          {copied ? 'Copied!' : 'Copy link'}
        </button>
      </div>
    </div>
  )
}

/**
 * Floating "AI first drafts" card over scene-3.jpg with working Personal / Client toggle pill.
 */
export function WhyAiDraftsCard() {
  const [mode, setMode] = useState<'personal' | 'client'>('personal')

  return (
    <div className="gr-j-why-float" data-j-why-float="">
      <div className="gr-j-why-float-head">
        <span className="gr-j-why-float-title">AI first drafts</span>
        <div className="gr-j-mode-toggle" role="group" aria-label="Account mode preview">
          <button
            type="button"
            className={`gr-j-mode-opt${mode === 'personal' ? ' is-active' : ''}`}
            onClick={() => setMode('personal')}
            aria-pressed={mode === 'personal'}
          >
            Personal
          </button>
          <button
            type="button"
            className={`gr-j-mode-opt${mode === 'client' ? ' is-active' : ''}`}
            onClick={() => setMode('client')}
            aria-pressed={mode === 'client'}
          >
            Client
          </button>
        </div>
      </div>

      <p className="gr-j-mini-prose">
        {mode === 'personal'
          ? '“Two lessons from rebuilding our onboarding in one weekend — keeping the copy plain mattered more than any animation.”'
          : '“Our coastal autumn itinerary is live: three small-group departures with local guides in October.”'}
      </p>

      <div className="gr-j-mini-row">
        <span className="gr-j-mini-sub">
          {mode === 'personal' ? 'Direct to your Buffer queue' : 'Holds for client link sign-off'}
        </span>
        <span className="gr-j-mini-tag gr-j-num">
          {mode === 'personal' ? '142 / 280' : '118 / 3,000'}
        </span>
      </div>
    </div>
  )
}
