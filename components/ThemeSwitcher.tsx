'use client'

import { useEffect, useState } from 'react'

const THEMES = [
  { id: 'stage', label: 'Stage', ground: '#0D1310', accent: '#E9B44C' },
  { id: 'paper', label: 'Paper', ground: '#F6F3EC', accent: '#1D4B3C' },
  { id: 'navy', label: 'Navy', ground: '#10305A', accent: '#FF5A36' },
  { id: 'cardboard', label: 'Cardboard', ground: '#C6AE86', accent: '#1F3A5F' },
] as const

/** compact is kept in the signature for callers; the switcher looks the same either way. */
export default function ThemeSwitcher(_: { compact?: boolean }) {
  const [theme, setTheme] = useState<string>('stage')

  useEffect(() => {
    const fallback = window.location.pathname === '/' ? 'paper' : 'stage'
    const stored = localStorage.getItem('gr-theme') || fallback
    setTheme(stored)
    // The layout's bootstrap sets this before paint; re-applying is harmless and covers
    // any entry point that rendered outside it.
    document.documentElement.setAttribute('data-theme', stored)
  }, [])

  function pick(id: string) {
    setTheme(id)
    document.documentElement.setAttribute('data-theme', id)
    localStorage.setItem('gr-theme', id)
  }

  return (
    <div
      role="group"
      aria-label="Colour theme"
      style={{ display: 'flex', gap: 7, alignItems: 'center' }}
    >
      {THEMES.map((t) => (
        <button
          key={t.id}
          onClick={() => pick(t.id)}
          aria-label={`${t.label} theme`}
          aria-pressed={theme === t.id}
          title={t.label}
          style={{
            width: 22,
            height: 22,
            borderRadius: '50%',
            background: t.ground,
            border: theme === t.id ? '2px solid var(--accent)' : '1px solid var(--line)',
            padding: 0,
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <span
            style={{
              position: 'absolute',
              inset: 0,
              background: t.accent,
              clipPath: 'polygon(100% 0, 100% 100%, 0 100%)',
            }}
          />
        </button>
      ))}
    </div>
  )
}
