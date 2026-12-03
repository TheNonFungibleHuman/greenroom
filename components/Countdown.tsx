'use client'

import { useEffect, useState } from 'react'

/**
 * A rate-limit notice that counts down.
 *
 * Buffer tells us how many seconds to wait; printing the clock time it lands on means the
 * number is wrong the moment it renders. This ticks, and it changes its own wording when
 * the wait is long enough to be the daily quota rather than a burst limit.
 */
export default function Countdown({
  retryAt,
  lead,
  tail = '.',
}: {
  retryAt: number
  /** Replaces the built-in sentence, so a caller can say what the wait is for. */
  lead?: string
  tail?: string
}) {
  const [left, setLeft] = useState(() => Math.max(0, retryAt - Date.now()))

  useEffect(() => {
    const update = () => {
      const next = Math.max(0, retryAt - Date.now())
      setLeft(next)
      return next
    }
    if (update() <= 0) return
    const id = window.setInterval(() => {
      if (update() <= 0) window.clearInterval(id)
    }, 1000)
    return () => window.clearInterval(id)
  }, [retryAt])

  if (left <= 0) {
    return lead ? (
      <>
        {lead}
        <span style={{ fontWeight: 600 }}>now</span>
        {tail}
      </>
    ) : (
      <>Buffer should be back — try again.</>
    )
  }

  const total = Math.floor(left / 1000)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60

  // A daily quota means a wait of hours. Three ticking numbers for a 21-hour wait is
  // noise, and nobody plans around the second — but a burst limit of four minutes is
  // worth watching tick. So the format follows the size of the wait.
  const clock =
    hours > 0 ? `${hours}h ${minutes}m` : `${minutes}:${String(seconds).padStart(2, '0')}`

  const opening =
    lead ??
    (hours > 0
      ? "Buffer's API quota for this app is used up. Back in "
      : 'Buffer is rate limiting this app. Try again in ')

  return (
    <>
      {opening}
      <span aria-live="off" style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 600 }}>
        {clock}
      </span>
      {tail}
    </>
  )
}
