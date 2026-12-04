'use client'

import { useEffect, useRef, useState } from 'react'

const KEY = 'gr-owner-name'

export function readOwnerName(): string {
  try {
    return (localStorage.getItem(KEY) ?? '').trim()
  } catch {
    return ''
  }
}

/**
 * What to call the person.
 *
 * Buffer hands us an organisation called "My Organization" and a set of channel handles.
 * Neither is a name, so the only honest source is the person themselves — this is asked
 * once and then used everywhere a client might see it.
 */
export default function OwnerNameField({
  onSaved,
}: {
  onSaved?: (name: string) => void
} = {}) {
  const [value, setValue] = useState('')
  const [status, setStatus] = useState<'idle' | 'saved' | 'error'>('idle')
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    setValue(readOwnerName())
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current)
    }
  }, [])

  function save(next: string) {
    setValue(next)
    try {
      if (next.trim()) localStorage.setItem(KEY, next.trim())
      else localStorage.removeItem(KEY)
      setStatus('saved')
      onSaved?.(next.trim())
    } catch {
      setStatus('error')
    }
    if (timerRef.current) window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => setStatus('idle'), 1600)
  }

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 14,
        flexWrap: 'wrap',
        minWidth: 0,
      }}
    >
      <div style={{ flex: '1 1 240px', minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <label
            htmlFor="owner-name"
            style={{ fontSize: 'var(--gr-fs-m)', fontWeight: 600, color: 'var(--ink)' }}
          >
            Your name
          </label>
          {status === 'saved' && (
            <span className="gr-chip" data-tone="ok" role="status">
              Saved
            </span>
          )}
          {status === 'error' && (
            <span className="gr-chip" data-tone="stop" role="alert">
              Storage blocked
            </span>
          )}
        </div>
        <div
          style={{
            fontSize: 'var(--gr-fs-s)',
            color: 'var(--ink-subtle)',
            marginTop: 4,
            lineHeight: 1.5,
          }}
        >
          Used as <strong style={{ color: 'var(--ink-muted)' }}>“{value.trim() || 'Your name'}&apos;s account”</strong>{' '}
          in the corner, and shown to your client on the review link.
        </div>
      </div>
      <input
        id="owner-name"
        className="gr-input"
        value={value}
        onChange={(e) => save(e.target.value)}
        placeholder="e.g. Alex Rivera"
        style={{ width: 'min(100%, 240px)', flex: '0 1 240px' }}
      />
    </div>
  )
}
