'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * The landing page's product demonstration.
 *
 * Four steps on the right, one sticky window on the left, and the window shows the
 * part of the product that step is talking about. It is built from the same tokens as
 * the app rather than a screenshot, so it stays sharp at any size and cannot drift
 * from what the product actually looks like.
 */

const STEPS = [
  {
    id: 'read',
    kicker: 'Step one',
    title: 'It starts with the account',
    body: 'Twenty four posts, four channels, the posting schedule each one keeps and its timezone. That is the brief, and you did not have to write it.',
  },
  {
    id: 'brief',
    kicker: 'Step two',
    title: 'You get a description you can argue with',
    body: 'What the account is, who it is for, what it is about, what it never does. Every draft after this is written against those lines, so the posts sound like one account and not like a model.',
  },
  {
    id: 'week',
    kicker: 'Step three',
    title: 'Each post is checked before you see it',
    body: 'The character limit for that channel, a slot in that channel timezone, and a flag when a post will look thin without an image.',
  },
  {
    id: 'client',
    kicker: 'Step four',
    title: 'Nothing publishes without your client',
    body: 'Everything goes to Buffer as a draft. Your client reads the calendar from one link, comments on the post they mean, and approves. It lands back in Buffer.',
  },
] as const

type StepId = (typeof STEPS)[number]['id']

export default function ScrollDemo() {
  const [active, setActive] = useState<StepId>('read')
  const refs = useRef<Record<string, HTMLElement | null>>({})

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        // The step closest to the top of the viewport wins, so scrolling back up
        // moves the window back instead of leaving it on the last step seen.
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        const id = visible[0]?.target.getAttribute('data-step') as StepId | undefined
        if (id) setActive(id)
      },
      { rootMargin: '-45% 0px -45% 0px', threshold: 0 },
    )
    for (const el of Object.values(refs.current)) if (el) observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div className="lp-demo">
      <div className="lp-demo-window">
        <Window active={active} />
      </div>

      <div className="lp-demo-steps">
        {STEPS.map((s) => (
          <section
            key={s.id}
            data-step={s.id}
            ref={(el) => {
              refs.current[s.id] = el
            }}
            className={`lp-step ${active === s.id ? 'is-active' : ''}`}
          >
            <div className="lp-step-kicker">{s.kicker}</div>
            <h3>{s.title}</h3>
            <p>{s.body}</p>
          </section>
        ))}
      </div>
    </div>
  )
}

function Window({ active }: { active: StepId }) {
  return (
    <div className="lp-win">
      <div className="lp-win-bar">
        <span className="lp-dot" />
        <span className="lp-dot" />
        <span className="lp-dot" />
        <span className="lp-win-title">Greenroom</span>
      </div>

      <div className="lp-win-body">
        {active === 'read' && <PaneRead />}
        {active === 'brief' && <PaneBrief />}
        {active === 'week' && <PaneWeek />}
        {active === 'client' && <PaneClient />}
      </div>
    </div>
  )
}

function PaneRead() {
  const rows = [
    ['LinkedIn', '6 posts', '09:00, 17:30'],
    ['X', '9 posts', '14:30'],
    ['Instagram', '4 posts', '10:00'],
    ['Threads', '5 posts', '09:00'],
  ]
  return (
    <div className="lp-pane" key="read">
      <div className="lp-pane-head">Reading meridian travel</div>
      <div className="lp-rows">
        {rows.map(([name, count, times]) => (
          <div className="lp-row" key={name}>
            <span className="lp-row-name">{name}</span>
            <span className="lp-row-count">{count}</span>
            <span className="lp-row-times">{times}</span>
          </div>
        ))}
      </div>
      <div className="lp-pane-foot">24 posts read. Timezone: Europe/London.</div>
    </div>
  )
}

function PaneBrief() {
  return (
    <div className="lp-pane" key="brief">
      <div className="lp-pane-head">This is a small travel agency.</div>
      <div className="lp-lab">Who it is for</div>
      <p className="lp-brief">families and couples who want a trip that feels considered rather than booked</p>
      <div className="lp-lab">What it never does</div>
      <div className="lp-chips">
        {['discount hype', 'bucket-list pressure', 'luxury posturing'].map((c) => (
          <span className="lp-chip" key={c}>
            {c}
          </span>
        ))}
      </div>
    </div>
  )
}

function PaneWeek() {
  const posts = [
    ['Mon 9', 'One night per hour in the air. That is our rule for long-haul.', 'Educational', '09:00'],
    ['Tue 10', 'A family moved their Rome week from August to late October.', 'Product', '14:30'],
    ['Wed 11', 'An unbooked day is the one thing worth paying for.', 'Opinion', '14:30'],
    ['Thu 12', 'Seven nights in Japan is not worth the flight. Eleven is.', 'Opinion', '10:00'],
  ]
  return (
    <div className="lp-pane" key="week">
      <div className="lp-pane-head">Week of 9 November</div>
      <div className="lp-posts">
        {posts.map(([day, text, pillar, time]) => (
          <div className="lp-post" key={day}>
            <span className="lp-lamp" />
            <span className="lp-post-day">{day}</span>
            <span className="lp-post-text">{text}</span>
            <span className="lp-post-pillar">{pillar}</span>
            <span className="lp-post-time">{time}</span>
          </div>
        ))}
      </div>
      <div className="lp-pane-foot">6 planned. Nothing publishes until your client approves.</div>
    </div>
  )
}

function PaneClient() {
  return (
    <div className="lp-pane" key="client">
      <div className="lp-pane-head">Meridian Travel&apos;s calendar</div>
      <div className="lp-client">
        <div className="lp-client-post">
          <div className="lp-client-who">Mon 9 Nov at 09:00</div>
          <p>One night per hour in the air. That is our rule for long-haul.</p>
        </div>
        <div className="lp-note">
          <div className="lp-note-who">Client</div>
          Can we make the Sicily example a bit more concrete?
        </div>
        <div className="lp-approve">Approve</div>
      </div>
    </div>
  )
}
