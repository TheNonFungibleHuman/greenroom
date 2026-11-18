'use client'

import { useRouter } from 'next/navigation'

/**
 * Replays the tours.
 *
 * The same switch that skips a tour brings it back: clearing the two keys means the week
 * tour opens on the next visit and the post tour on the next post opened. A person who
 * skipped in a hurry should not be locked out of the explanation.
 */
export default function TourButton() {
  const router = useRouter()

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 13.5, fontWeight: 600 }}>Take the tour</div>
        <div style={{ fontSize: 12, color: 'var(--ink-subtle)', marginTop: 2, lineHeight: 1.5 }}>
          A short walkthrough of the week and a post. It runs once; this brings it back.
        </div>
      </div>
      <button
        className="btn-ghost"
        onClick={() => {
          try {
            localStorage.removeItem('gr-tour-v1-personal')
            localStorage.removeItem('gr-tour-v1-client')
            localStorage.removeItem('gr-tour-v1-post')
          } catch {
            /* storage may be blocked; the tours still run on a fresh browser */
          }
          router.push('/week')
        }}
        style={{ fontSize: 12, padding: '6px 12px' }}
      >
        Start
      </button>
    </div>
  )
}
