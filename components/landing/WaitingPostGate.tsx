'use client'

import { useState } from 'react'
import PlatformIcon from '../PlatformIcon'

const DEMO_POST = {
  channel: 'Meridian Travel',
  service: 'threads' as const,
  slot: 'Wed 09:00',
  text: 'Everyone goes to Lisbon in July. Go in October and the same city has room for you.',
  approvedText:
    'Everyone goes to Lisbon in July. Go in October, or add Porto, and the city has room.',
  note: 'Client: Add Porto if we can.',
  approvedNote: 'Edit saved. Cleared for Wed 09:00.',
}

const CLEARED_SIBLINGS = [
  {
    service: 'twitter' as const,
    label: 'X',
    text: 'Two cities beat three.',
    state: 'Cleared',
  },
  {
    service: 'linkedin' as const,
    label: 'LinkedIn',
    text: 'Three hotel checks.',
    state: 'Cleared',
  },
]

interface WaitingPostGateProps {
  variant?: 'hero' | 'passed'
}

export default function WaitingPostGate({ variant = 'hero' }: WaitingPostGateProps) {
  const [approved, setApproved] = useState(false)

  if (variant === 'passed') {
    return (
      <div className="gr-passed-card" data-slot="close-gate" data-kind="product" data-ui="">
        <div className="gr-gate-head">
          <span className="gr-lamp-pill is-ok">
            <span className="gr-lamp gr-lamp-ok" aria-hidden="true" />
            Approved
          </span>
          <span className="gr-gate-slot">{DEMO_POST.channel}</span>
          <span className="gr-gate-channel">
            <PlatformIcon service={DEMO_POST.service} size={14} brand={false} />
            <span>Threads</span>
          </span>
          <span className="gr-gate-slot">{DEMO_POST.slot}</span>
        </div>
        <p className="gr-gate-body">{DEMO_POST.approvedText}</p>
        <div className="gr-passed-foot">
          <span>Queued in Buffer</span>
        </div>
      </div>
    )
  }

  return (
    <div className="gr-gate-stage" data-slot="hero-gate" data-kind="product" data-ui="">
      <div className="gr-gate-lane">
        <div className="gr-gate-head">
          <span className={`gr-lamp-pill ${approved ? 'is-ok' : 'is-wait'}`}>
            <span
              className={`gr-lamp ${approved ? 'gr-lamp-ok' : 'gr-lamp-wait'}`}
              aria-hidden="true"
            />
            {approved ? 'Approved' : 'Waiting'}
          </span>
          <span className="gr-gate-slot">{DEMO_POST.channel}</span>
          <span className="gr-gate-channel">
            <PlatformIcon service={DEMO_POST.service} size={14} brand={false} />
            <span>Threads</span>
          </span>
          <span className="gr-gate-slot">{DEMO_POST.slot}</span>
        </div>

        <p key={approved ? 'approved-body' : 'wait-body'} className="gr-gate-body gr-gate-swap">
          {approved ? DEMO_POST.approvedText : DEMO_POST.text}
        </p>
        <p key={approved ? 'approved-note' : 'wait-note'} className="gr-gate-note gr-gate-swap">
          {approved ? DEMO_POST.approvedNote : DEMO_POST.note}
        </p>

        <div className="gr-gate-foot">
          <span className="gr-gate-state">
            {approved ? 'Queued in Buffer' : 'Draft in Buffer'}
          </span>
          <button
            type="button"
            className="gr-gate-action"
            onClick={() => setApproved((value) => !value)}
            aria-pressed={approved}
          >
            {approved ? 'Reset demo' : 'Approve post'}
          </button>
        </div>
      </div>

      <ul className="gr-gate-queue" aria-label="Cleared posts this week">
        {CLEARED_SIBLINGS.map((item) => (
          <li key={item.label} className="gr-queue-row">
            <span className="gr-queue-channel" title={item.label}>
              <PlatformIcon service={item.service} size={14} brand={false} />
              <span className="gr-sr-only">{item.label}</span>
            </span>
            <span className="gr-queue-copy">{item.text}</span>
            <span className="gr-queue-status">{item.state}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
