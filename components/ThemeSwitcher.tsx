'use client'

import { useEffect, useState } from 'react'

const THEMES = [
  { id: 'stage', label: 'Stage', ground: '#090D0B', accent: '#E9B44C' },
  { id: 'paper', label: 'Paper', ground: '#F6F3EC', accent: '#1D4B3C' },
  { id: 'navy', label: 'Navy', ground: '#0B2140', accent: '#FF5A36' },
  { id: 'cardboard', label: 'Cardboard', ground: '#C6AE86', accent: '#1F3A5F' },
] as const

type ThemeId = (typeof THEMES)[number]['id']

function isTheme(value: string | null | undefined): value is ThemeId {
  return THEMES.some((t) => t.id === value)
}

/**
 * The palette switcher.
 *
 * The pre-paint script in the layout has already written `data-theme` before
 * this mounts, so the document and the control agree from the first paint: the
 * initial state is `null` (nothing pressed) and the effect reads the document
 * rather than guessing. Guessing 'stage' made the Stage dot claim to be active
 * on a cold load of `/`, which opens in Paper.
 *
 * `layout="grid"` is the 52px dock: four swatches as a 2×2 block. `compact`
 * tightens the gaps for a header that already has its own spacing.
 */
export default function ThemeSwitcher({
  compact = false,
  layout = 'row',
}: {
  compact?: boolean
  layout?: 'row' | 'grid'
}) {
  const [theme, setTheme] = useState<ThemeId | null>(null)

  useEffect(() => {
    let stored: string | null = null
    try {
      stored = localStorage.getItem('gr-theme')
    } catch {
      /* storage may be blocked; the document still carries the theme */
    }
    const current = document.documentElement.dataset.theme
    const fallback: ThemeId = window.location.pathname === '/' ? 'paper' : 'stage'
    const next: ThemeId = isTheme(stored) ? stored : isTheme(current) ? current : fallback
    setTheme(next)
    // The bootstrap normally set this already. Re-applying covers any entry
    // point that rendered outside it, and keeps the control honest.
    if (document.documentElement.dataset.theme !== next) {
      document.documentElement.setAttribute('data-theme', next)
    }
  }, [])

  function pick(id: ThemeId) {
    setTheme(id)
    document.documentElement.setAttribute('data-theme', id)
    try {
      localStorage.setItem('gr-theme', id)
    } catch {
      /* a preference that cannot be saved still applies for this page */
    }
  }

  return (
    <div
      className="gr-themes"
      data-layout={layout}
      data-compact={compact ? 'true' : 'false'}
      role="group"
      aria-label="Colour theme"
    >
      {THEMES.map((t) => (
        <button
          key={t.id}
          type="button"
          className="gr-swatch"
          onClick={() => pick(t.id)}
          aria-label={`${t.label} theme`}
          aria-pressed={theme === t.id}
          title={t.label}
          style={{ '--sw-ground': t.ground, '--sw-accent': t.accent } as React.CSSProperties}
        >
          <span className="gr-swatch-dot" aria-hidden="true" />
        </button>
      ))}
    </div>
  )
}
