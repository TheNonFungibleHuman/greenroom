'use client'

import { useEffect, useId, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import PlatformIcon from '../PlatformIcon'

gsap.registerPlugin(ScrollTrigger)

type DemoKind = 'client' | 'preflight' | 'composer'
type ComposerChannel = 'linkedin' | 'twitter' | 'threads'

interface ShotDemoProps {
  kind: DemoKind
  slot: string
  caption: string
  className?: string
}

const CLIENT_POSTS = [
  {
    id: 'wed',
    day: 'Wed 25',
    time: '09:00',
    service: 'threads' as const,
    channel: 'Threads',
    title: 'Nights on the ground',
    text: 'Everyone goes to Lisbon in July. Go in October and the same city has room for you.',
    noteAuthor: 'Marta Reis',
    noteTime: 'Mon 23 Nov, 18:12',
    note: 'Looks great, love the Porto angle.',
  },
  {
    id: 'thu',
    day: 'Thu 26',
    time: '09:00',
    service: 'linkedin' as const,
    channel: 'LinkedIn',
    title: 'Three hotel checks',
    text: 'Three things we check before recommending a hotel: the walk to breakfast, the noise at night, and whether the photos are recent.',
    noteAuthor: 'Marta Reis',
    noteTime: 'Tue 24 Nov, 10:05',
    note: 'Spot on for our winter partners.',
  },
  {
    id: 'sat',
    day: 'Sat 28',
    time: '10:00',
    service: 'instagram' as const,
    channel: 'Instagram',
    title: 'The Seville tram',
    text: 'We cut the airport transfer from the Seville week. The tram takes eleven minutes and costs two euros.',
    noteAuthor: 'Marta Reis',
    noteTime: 'Tue 24 Nov, 11:20',
    note: 'Keep the morning slot at 10:00.',
  },
] as const

const COMPOSER_CHANNELS: {
  id: ComposerChannel
  label: string
  handle: string
  limit: number
  meta: string
}[] = [
  { id: 'linkedin', label: 'LinkedIn', handle: 'Meridian Travel', limit: 3000, meta: 'Company · Wed 09:00' },
  { id: 'twitter', label: 'X', handle: '@meridiantravel', limit: 280, meta: 'Wed 14:30' },
  { id: 'threads', label: 'Threads', handle: 'meridiantravel', limit: 500, meta: 'Wed 09:00' },
]

const PREFLIGHT_STANDARD =
  'Everyone goes to Lisbon in July. Go in October, or add Porto, and the city has room for a slower week.'

const PREFLIGHT_OVER =
  'Everyone goes to Lisbon in July, when the tram lines stretch around every corner and even the quietest guesthouses in Alfama are booked out months in advance. Go in October instead, when the Atlantic breeze cools down the hills, the ferries across the Tagus run half-empty, and you can actually sit at a corner table in Chiado without waiting forty minutes. Pair three nights in Lisbon with two nights up the coast in Porto and two days along the Douro rail line, skipping every internal flight and midday airport queue along the way for a calmer autumn.'

export default function ShotDemo({
  kind,
  slot,
  caption,
  className = 'gr-craft-frame',
}: ShotDemoProps) {
  const rootRef = useRef<HTMLElement>(null)
  const composerInputId = useId()

  // Client review mock state
  const [selectedPostId, setSelectedPostId] = useState<'wed' | 'thu' | 'sat'>('wed')
  const [approvedIds, setApprovedIds] = useState<string[]>([])

  // Preflight mock state
  const [simulateOver, setSimulateOver] = useState(false)

  // Manual composer mock state
  const [draftText, setDraftText] = useState(
    'Add Porto in October too. Two cities beat three, and the rail line takes under three hours.',
  )
  const [activeChannels, setActiveChannels] = useState<ComposerChannel[]>([
    'linkedin',
    'twitter',
    'threads',
  ])

  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from(root.querySelectorAll('.gr-mock-animate'), {
        y: 10,
        duration: 0.42,
        stagger: 0.05,
        ease: 'power3.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: root,
          start: 'top 80%',
          once: true,
        },
      })
    })

    return () => {
      mm.revert()
    }
  }, [])

  const toggleApproved = (id: string) => {
    setApprovedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }

  const toggleComposerChannel = (ch: ComposerChannel) => {
    setActiveChannels((prev) => {
      if (prev.includes(ch)) {
        return prev.length > 1 ? prev.filter((item) => item !== ch) : prev
      }
      return [...prev, ch]
    })
  }

  const activeClientPost =
    CLIENT_POSTS.find((p) => p.id === selectedPostId) ?? CLIENT_POSTS[0]
  const clientApproved = approvedIds.includes(activeClientPost.id)

  const preflightCopy = simulateOver ? PREFLIGHT_OVER : PREFLIGHT_STANDARD
  const preflightLen = preflightCopy.length
  const preflightPass = preflightLen <= 500
  const preflightLit = Math.min(100, Math.round((preflightLen / 500) * 100))

  return (
    <figure
      ref={rootRef}
      className={className}
      data-slot={slot}
      data-kind="product"
      data-reveal=""
      data-reveal-media=""
    >
      <div className="gr-mock-frame">
        {kind === 'client' && (
          <div className="gr-mock-client">
            <div className="gr-mock-chrome">
              <div className="gr-desk-client">
                <span className="gr-monogram" aria-hidden="true">
                  MT
                </span>
                <div className="gr-desk-client-text">
                  <span className="gr-desk-client-name">Meridian Travel · Client Review</span>
                  <span className="gr-desk-client-sub">greenroom.app/r/meridian</span>
                </div>
              </div>
              <span className="gr-chip">No Buffer login required</span>
            </div>

            <div className="gr-mock-client-grid">
              <div className="gr-mock-cal gr-mock-animate">
                <div className="gr-mock-cal-head">
                  <span>November 2026</span>
                  <span className="gr-tabular">3 posts in review</span>
                </div>
                <div className="gr-mock-cal-list" role="list" aria-label="Posts in client review">
                  {CLIENT_POSTS.map((post) => {
                    const isSelected = post.id === activeClientPost.id
                    const isOk = approvedIds.includes(post.id)
                    return (
                      <button
                        key={post.id}
                        type="button"
                        className={`gr-mock-cal-row ${isSelected ? 'is-selected' : ''}`}
                        onClick={() => setSelectedPostId(post.id)}
                        aria-pressed={isSelected}
                      >
                        <span className="gr-mock-cal-date">
                          <strong>{post.day}</strong>
                          <span>{post.time}</span>
                        </span>
                        <span className="gr-mock-cal-main">
                          <span className="gr-mock-cal-title">{post.title}</span>
                          <span className="gr-mock-cal-ch">
                            <PlatformIcon service={post.service} size={12} brand={false} />
                            <span>{post.channel}</span>
                          </span>
                        </span>
                        <span
                          className={`gr-cue-lamp ${isOk ? 'is-ok' : 'is-wait'}`}
                          aria-hidden="true"
                        />
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="gr-mock-inspector gr-mock-animate">
                <div className="gr-desk-card-head">
                  <div className="gr-desk-post-title-row">
                    <span className="gr-desk-post-title">{activeClientPost.title}</span>
                    <span className="gr-chip" data-tone={clientApproved ? 'ok' : 'wait'}>
                      {clientApproved ? 'Approved · Queued' : 'Waiting on Marta'}
                    </span>
                  </div>
                  <span className="gr-desk-post-meta">
                    {activeClientPost.day} Nov · {activeClientPost.time} · {activeClientPost.channel}
                  </span>
                </div>

                <p className="gr-gate-body">{activeClientPost.text}</p>

                <div className="gr-client-note-card">
                  <span className="gr-avatar-sm" aria-hidden="true">
                    MR
                  </span>
                  <div className="gr-client-note-body">
                    <div className="gr-client-note-head">
                      <strong>{activeClientPost.noteAuthor}</strong>
                      <span>{activeClientPost.noteTime}</span>
                    </div>
                    <p>{activeClientPost.note}</p>
                  </div>
                </div>

                <div className="gr-gate-foot">
                  <span className="gr-gate-state">
                    {clientApproved ? 'Moved to Buffer queue' : 'Waits as Buffer draft'}
                  </span>
                  <button
                    type="button"
                    className={`gr-gate-action ${clientApproved ? 'is-reset' : 'is-primary'}`}
                    onClick={() => toggleApproved(activeClientPost.id)}
                    aria-pressed={clientApproved}
                  >
                    {clientApproved ? 'Reset approval' : 'Approve post'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {kind === 'preflight' && (
          <div className="gr-mock-preflight">
            <div className="gr-mock-chrome">
              <div className="gr-desk-client">
                <PlatformIcon service="threads" size={16} brand={false} />
                <div className="gr-desk-client-text">
                  <span className="gr-desk-client-name">meridiantravel · Threads</span>
                  <span className="gr-desk-client-sub">Wed 25 Nov, 09:00 · Europe/London</span>
                </div>
              </div>

              <button
                type="button"
                className="gr-channel-btn"
                onClick={() => setSimulateOver((v) => !v)}
                aria-pressed={simulateOver}
              >
                {simulateOver ? 'Restore valid copy' : 'Simulate over-limit'}
              </button>
            </div>

            <div className="gr-mock-pf-card gr-mock-animate">
              <p className="gr-mock-pf-copy">{preflightCopy}</p>
              <div className="gr-mock-visual-tag">
                <span className="gr-chip" data-tone="ok">
                  Visual attached · porto-rail.jpg (3:2)
                </span>
              </div>
            </div>

            <div className="gr-mock-pf-panel gr-mock-animate">
              <div className="gr-pf-head">
                <span className="gr-desk-client-name">Preflight</span>
                <span className="gr-chip" data-tone={preflightPass ? 'ok' : 'stop'}>
                  {preflightPass ? '4 / 4' : '3 / 4'}
                </span>
              </div>

              <div className="gr-pf-ruler-wrap">
                <div className="gr-pf-ruler-meta">
                  <span>UTF-16 limit</span>
                  <span className="gr-tabular">{preflightLen} / 500</span>
                </div>
                <div
                  className={`gr-ruler ${!preflightPass ? 'is-over' : ''}`}
                  style={{ '--lit': `${preflightLit}%` } as React.CSSProperties}
                  aria-hidden="true"
                />
              </div>

              <ul className="gr-stage-checks">
                <li>
                  <span className="gr-check-label">
                    <span
                      className={`gr-cue-lamp ${preflightPass ? 'is-ok' : 'is-stop'}`}
                      aria-hidden="true"
                    />
                    <span>{preflightPass ? 'Fits Threads' : 'Over the Threads limit'}</span>
                  </span>
                  <span className="gr-tabular">
                    {preflightPass ? `${preflightLen} / 500` : `+${preflightLen - 500} over`}
                  </span>
                </li>
                <li>
                  <span className="gr-check-label">
                    <span className="gr-cue-lamp is-ok" aria-hidden="true" />
                    <span>Has a visual</span>
                  </span>
                  <span className="gr-tabular">1 image</span>
                </li>
                <li>
                  <span className="gr-check-label">
                    <span className="gr-cue-lamp is-ok" aria-hidden="true" />
                    <span>Not already queued</span>
                  </span>
                  <span className="gr-muted-meta">Unique</span>
                </li>
                <li>
                  <span className="gr-check-label">
                    <span className="gr-cue-lamp is-ok" aria-hidden="true" />
                    <span>Under the daily limit</span>
                  </span>
                  <span className="gr-tabular">1 of 2 today</span>
                </li>
              </ul>

              <div className="gr-gate-foot">
                <span className="gr-gate-state">
                  {preflightPass
                    ? 'All checks clear · Ready for client link'
                    : 'Locked until copy fits 500 UTF-16'}
                </span>
                <button
                  type="button"
                  className="gr-gate-action is-primary"
                  disabled={!preflightPass}
                >
                  Send to review
                </button>
              </div>
            </div>
          </div>
        )}

        {kind === 'composer' && (
          <div className="gr-mock-composer">
            <div className="gr-mock-chrome">
              <div className="gr-desk-client">
                <span className="gr-desk-client-name">Write one · Manual composer</span>
              </div>
              <span className="gr-chip">No AI · Live sync</span>
            </div>

            <div className="gr-mock-composer-grid">
              <div className="gr-mock-editor gr-mock-animate">
                <label htmlFor={composerInputId} className="gr-mock-editor-label">
                  Draft copy (edit live)
                </label>
                <textarea
                  id={composerInputId}
                  className="gr-mock-textarea"
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  rows={4}
                />
                <div className="gr-channel-pills" role="group" aria-label="Target channels">
                  {COMPOSER_CHANNELS.map((ch) => {
                    const active = activeChannels.includes(ch.id)
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        className="gr-channel-btn"
                        aria-pressed={active}
                        onClick={() => toggleComposerChannel(ch.id)}
                      >
                        <PlatformIcon service={ch.id} size={13} brand={false} />
                        <span>{ch.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="gr-mock-previews gr-mock-animate">
                {COMPOSER_CHANNELS.filter((c) => activeChannels.includes(c.id)).map((ch) => {
                  const len = draftText.length
                  const fits = len <= ch.limit
                  return (
                    <div key={ch.id} className="gr-mock-preview-card">
                      <div className="gr-mock-preview-head">
                        <span className="gr-stage-ch">
                          <PlatformIcon service={ch.id} size={13} brand={false} />
                          <span>{ch.handle}</span>
                        </span>
                        <span className="gr-chip" data-tone={fits ? 'ok' : 'stop'}>
                          {len} / {ch.limit.toLocaleString('en-US')}
                        </span>
                      </div>
                      <p className="gr-mock-preview-copy">
                        {draftText || 'Type above to preview across every selected channel.'}
                      </p>
                      <span className="gr-mock-preview-meta">{ch.meta}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      <figcaption className="gr-caption">{caption}</figcaption>
    </figure>
  )
}
