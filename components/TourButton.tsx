'use client'

import { useRouter } from 'next/navigation'
import { POST_TOUR_KEY, weekTourKey } from '@/lib/tour'

/**
 * Replays the tours.
 *
 * Clearing the tour keys means the week tour opens on the next visit and the post tour
 * opens the next time a post is inspected. A person who skipped in a hurry should not be
 * locked out of the walkthrough.
 */
export default function TourButton() {
  const router = useRouter()

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
      <div style={{ flex: '1 1 220px', minWidth: 0 }}>
        <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink)' }}>Take the tour</div>
        <div style={{ fontSize: 12, color: 'var(--ink-subtle)', marginTop: 2, lineHeight: 1.5 }}>
          A short walkthrough of the week and post stage. It runs once; this brings it back.
        </div>
      </div>
      <button
        type="button"
        className="btn-ghost"
        onClick={() => {
          try {
            localStorage.removeItem(weekTourKey('personal'))
            localStorage.removeItem(weekTourKey('client'))
            localStorage.removeItem(POST_TOUR_KEY)
          } catch {
            /* storage may be blocked; the tours still run on a fresh browser */
          }
          router.push('/week')
        }}
        style={{
          fontSize: 12.5,
          padding: '7px 14px',
          minHeight: 34,
          borderRadius: 'var(--gr-r-ctl)',
        }}
      >
        Start
      </button>
    </div>
  )
}
