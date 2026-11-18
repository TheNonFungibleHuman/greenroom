'use client'

import { useEffect, useState } from 'react'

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
export default function OwnerNameField() {
  const [value, setValue] = useState('')

  useEffect(() => {
    setValue(readOwnerName())
  }, [])

  function save(next: string) {
    setValue(next)
    try {
      if (next.trim()) localStorage.setItem(KEY, next.trim())
      else localStorage.removeItem(KEY)
    } catch {
      /* storage may be blocked; the field still shows what they typed */
    }
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{ flex: 1 }}>
        <label htmlFor="owner-name" style={{ fontSize: 13.5, fontWeight: 600 }}>
          Your name
        </label>
        <div style={{ fontSize: 12, color: 'var(--ink-subtle)', marginTop: 2, lineHeight: 1.5 }}>
          Used as <strong>“{value.trim() || 'Your name'}&apos;s account”</strong> in the corner, and
          shown to your client on the review link.
        </div>
      </div>
      <input
        id="owner-name"
        value={value}
        onChange={(e) => save(e.target.value)}
        placeholder="Hanif Olayiwola"
        style={{
          width: 220,
          padding: '8px 12px',
          borderRadius: 8,
          border: '1px solid var(--line)',
          background: 'var(--surface)',
          color: 'var(--ink)',
          fontSize: 13,
          fontFamily: 'inherit',
        }}
      />
    </div>
  )
}
