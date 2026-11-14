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
    title: 'Connect the account you already run',
    body: 'Twenty four posts, four channels, the posting schedule each one keeps and its timezone. Greenroom reads all of it, so the week starts from the account rather than from a blank page.',
  },
  {
    id: 'brief',
    kicker: 'Step two',
    title: 'Write the week, or let it draft',
    body: 'Open the empty slots and write into them yourself, or ask for a first draft in the account voice. Either way you edit before anything leaves, and either way the rest of this works the same.',
  },
  {
    id: 'week',
    kicker: 'Step three',
    title: 'Every post is checked against its channel',
    body: 'The character limit for that network, a slot in that channel timezone, and a flag when a post will look thin without an image. You see the problem here, not after it publishes.',
  },
  {
    id: 'client',
    kicker: 'Step four',
    title: 'Your client works on the same calendar',
    body: 'One link, and they do not need a Buffer account. They open the month, leave a note on any post, and approve it. The note appears in your week, and nothing gets scheduled in Buffer until they approve.',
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
      <style>{`
        .lp-demo { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, .9fr); gap: 60px; margin-top: 52px; align-items: start; }
        .lp-demo-window { position: sticky; top: 92px; }
        .lp-demo-steps { display: flex; flex-direction: column; gap: 13vh; padding: 2vh 0 6vh; }

        .lp-step { opacity: .3; transition: opacity .34s ease, transform .34s ease; transform: translateY(5px); }
        .lp-step.is-active { opacity: 1; transform: none; }
        .lp-step-kicker { font-size: 10.5px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; color: var(--accent); margin-bottom: 10px; }
        .lp-step h3 { font-family: var(--font-prose); font-size: 24px; line-height: 1.16; letter-spacing: -0.015em; font-weight: 600; margin: 0 0 10px; }
        .lp-step p { font-size: 14px; line-height: 1.66; color: var(--ink-muted); margin: 0; max-width: 38ch; }

        .lp-win { background: var(--surface); border: 1px solid var(--line); border-radius: 15px; overflow: hidden; box-shadow: 0 1px 2px rgba(0,0,0,.06), 0 30px 64px -26px rgba(0,0,0,.42); }
        .lp-win-bar { display: flex; align-items: center; gap: 7px; padding: 12px 15px; border-bottom: 1px solid var(--line); background: var(--surface-2); }
        .lp-dot { width: 9px; height: 9px; border-radius: 50%; background: var(--line); }
        .lp-win-title { margin-left: 10px; font-size: 11px; color: var(--ink-subtle); }
        .lp-win-body { padding: 22px; min-height: 340px; }

        @keyframes lpIn { from { opacity: 0; transform: translateY(7px) } to { opacity: 1; transform: none } }
        .lp-pane { animation: lpIn .44s cubic-bezier(.2,.7,.3,1) both; }
        .lp-pane-head { font-family: var(--font-prose); font-size: 17px; font-weight: 600; letter-spacing: -0.02em; margin-bottom: 16px; }
        .lp-lab { font-size: 9.5px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; color: var(--ink-subtle); margin: 16px 0 7px; }
        .lp-rows { display: flex; flex-direction: column; gap: 1px; background: var(--line); border: 1px solid var(--line); border-radius: 10px; overflow: hidden; }
        .lp-row { display: flex; align-items: center; gap: 12px; padding: 12px 14px; background: var(--surface); font-size: 12.5px; }
        .lp-row-name { font-weight: 600; min-width: 88px; }
        .lp-row-count { color: var(--ink-muted); }
        .lp-row-times { margin-left: auto; font-size: 11px; color: var(--ink-subtle); font-variant-numeric: tabular-nums; }
        .lp-pane-foot { margin-top: 14px; font-size: 11px; color: var(--ink-subtle); }
        .lp-brief { font-size: 13px; line-height: 1.6; margin: 0; color: var(--ink); font-family: var(--font-prose); }
        .lp-chips { display: flex; flex-wrap: wrap; gap: 6px; }
        .lp-chip { font-size: 11px; padding: 4px 10px; border-radius: 100px; background: var(--surface-2); color: var(--ink-muted); }
        .lp-posts { display: flex; flex-direction: column; }
        .lp-post { display: flex; align-items: center; gap: 9px; font-size: 12px; padding: 9px 0; border-bottom: 1px solid var(--line); }
        .lp-lamp { width: 7px; height: 7px; border-radius: 50%; background: var(--lamp-wait); flex: 0 0 auto; }
        .lp-post-day { min-width: 44px; font-weight: 600; color: var(--ink-muted); font-size: 11px; }
        .lp-post-text { flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-family: var(--font-prose); }
        .lp-post-pillar { font-size: 9.5px; color: var(--ink-muted); background: var(--surface-2); padding: 2px 8px; border-radius: 100px; }
        .lp-post-time { font-size: 10.5px; color: var(--ink-subtle); font-variant-numeric: tabular-nums; }
        .lp-client { display: flex; flex-direction: column; gap: 11px; }
        .lp-client-post { border: 1px solid var(--line); border-radius: 10px; padding: 13px 15px; }
        .lp-client-who { font-size: 10px; color: var(--ink-subtle); margin-bottom: 6px; }
        .lp-client-post p { margin: 0; font-size: 12.5px; line-height: 1.6; font-family: var(--font-prose); }
        .lp-note { background: var(--surface-2); border-radius: 10px; padding: 11px 13px; font-size: 12px; line-height: 1.55; }
        .lp-note-who { font-size: 10px; font-weight: 700; color: var(--ink-subtle); margin-bottom: 4px; }
        .lp-approve { align-self: flex-start; background: var(--accent); color: var(--accent-ink); font-size: 12px; font-weight: 700; padding: 8px 18px; border-radius: 100px; }

        @media (max-width: 900px) {
          .lp-demo { grid-template-columns: 1fr; gap: 30px; }
          .lp-demo-window { position: static; }
          .lp-demo-steps { gap: 56px; padding: 0; }
          .lp-step { opacity: 1; transform: none; }
        }
        @media (prefers-reduced-motion: reduce) {
          .lp-pane { animation: none; }
          .lp-step { transition: none; }
        }
      `}</style>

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
