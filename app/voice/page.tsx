'use client'

import { refreshThen } from '@/lib/refresh-session'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import StepShell from '@/components/StepShell'
import { readBrand } from '@/lib/client-store'
import type { AccountBrief } from '@/lib/seed'

type Declaration = {
  summary: string
  goal: string
  weAre: string[]
  weArent: string[]
  wordsUse: string[]
  wordsAvoid: string[]
}

type Traits = {
  avgWords: number
  shortest: number
  longest: number
  weVsI: number
  hashtags: number
  questions: number
  sample: string
  source: 'ai' | 'derived'
  posts: number
  brief?: AccountBrief
  declaration: Declaration
}

const KEY = 'gr-voice'

/**
 * The voice screen as a declaration, not a report.
 *
 * Brands publish a "how we sound" page with a goal, a statement of who they are and
 * who they are not, and the words they will and will not use. That shape is more
 * useful than a chart, because it is the thing a writer can check a sentence
 * against — and it is editable, because a measurement is only a starting guess.
 */
export default function Voice() {
  const router = useRouter()
  const [t, setT] = useState<Traits | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [draft, setDraft] = useState<Declaration | null>(null)
  const [editing, setEditing] = useState(false)

  const [inWorkspace, setInWorkspace] = useState(false)

  useEffect(() => {
    try {
      setInWorkspace(localStorage.getItem('gr-onboarded') === '1')
    } catch {
      /* stays in setup mode */
    }
    let cancelled = false
    fetch('/api/voice', { cache: 'no-store' })
      .then(async (res) => {
        if (res.status === 401) return refreshThen('/voice')
        const body = await res.json()
        if (!res.ok) throw new Error(body?.message ?? 'Could not read your writing.')
        if (cancelled) return
        setT(body as Traits)

        // An edited declaration wins over the generated one on every later visit.
        let saved: Declaration | null = null
        try {
          const raw = localStorage.getItem(KEY)
          if (raw) saved = JSON.parse(raw) as Declaration
        } catch {
          /* a broken entry falls back to the generated declaration */
        }
        setDraft(saved ?? (body as Traits).declaration)
      })
      .catch((e) => !cancelled && setError(e.message))
    return () => {
      cancelled = true
    }
  }, [router])

  function save(next: Declaration) {
    setDraft(next)
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      /* the declaration still applies for this visit */
    }
    // Sync edited voice back into gr-brief so /week and /api/plan receive it.
    try {
      const rawBrief = localStorage.getItem('gr-brief')
      const baseBrief = rawBrief
        ? (JSON.parse(rawBrief) as AccountBrief & Record<string, unknown>)
        : (t?.brief ?? readBrand()?.brief)
      if (baseBrief) {
        localStorage.setItem(
          'gr-brief',
          JSON.stringify({
            ...baseBrief,
            goal: next.goal,
            summary: next.summary,
            voice: next,
          }),
        )
      }
    } catch {
      /* storage may be blocked; declaration still applies for this visit */
    }
  }

  const d = draft

  return (
    <StepShell step="Step 1 of 3" width={720}>
      <style>{`
        .gr-voice-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }
        @media (max-width: 600px) {
          .gr-voice-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div>
        <h1 style={h1}>This is how you sound.</h1>
        {t && (
          <p style={{ ...sub, marginTop: 10 }}>
            Read from <span style={{ fontVariantNumeric: 'tabular-nums' }}>{t.posts}</span> posts.
            Edit anything that is wrong — every draft after this leans on it.
          </p>
        )}
      </div>

      {error && (
        <section
          className="card"
          style={{
            padding: '18px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
            boxShadow: 'inset 0 0 0 1px color-mix(in srgb, var(--stop) 35%, var(--line))',
          }}
        >
          <p style={{ ...sub, color: 'var(--ink)' }}>{error}</p>
          <div>
            <button type="button" className="btn" onClick={() => location.reload()}>
              Try again
            </button>
          </div>
        </section>
      )}

      {/* skeleton — the page pauses on a real request, so it holds the shape */}
      {!t && !error && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} aria-hidden="true">
          <div className="skeleton" style={{ height: 96, borderRadius: 'var(--gr-r-card)' }} />
          <div className="gr-voice-grid">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="skeleton" style={{ height: 76, borderRadius: 'var(--gr-r-card)' }} />
            ))}
          </div>
          <div className="skeleton" style={{ height: 120, borderRadius: 'var(--gr-r-card)' }} />
        </div>
      )}

      {t && d && (
        <>
          {/* the declaration */}
          <div
            className="card"
            style={{
              padding: 'clamp(18px, 3vw, 24px)',
              display: 'flex',
              flexDirection: 'column',
              gap: 18,
            }}
          >
            <div>
              <div style={label}>What this account is for</div>
              {editing ? (
                <input
                  className="gr-input"
                  value={d.goal}
                  onChange={(e) => save({ ...d, goal: e.target.value })}
                  style={{ marginTop: 8, fontSize: 17, fontFamily: 'var(--font-prose)' }}
                  aria-label="Goal"
                />
              ) : (
                <p className="prose" style={{ fontSize: 20, lineHeight: 1.4, marginTop: 6 }}>
                  {d.goal}
                </p>
              )}
            </div>

            <div>
              <div style={label}>In one sentence</div>
              {editing ? (
                <textarea
                  className="gr-input"
                  value={d.summary}
                  onChange={(e) => save({ ...d, summary: e.target.value })}
                  rows={2}
                  style={{
                    marginTop: 8,
                    resize: 'vertical',
                    fontFamily: 'var(--font-prose)',
                    lineHeight: 1.5,
                  }}
                  aria-label="Summary"
                />
              ) : (
                <p
                  style={{
                    fontSize: 14.5,
                    lineHeight: 1.55,
                    color: 'var(--ink-muted)',
                    marginTop: 5,
                  }}
                >
                  {d.summary}
                </p>
              )}
            </div>

            <div className="gr-voice-grid">
              <div>
                <div style={label}>Who we are</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                  {d.weAre.map((x) => (
                    <span key={x} className="gr-chip">
                      {x}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <div style={label}>Who we are not</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                  {d.weArent.map((x) => (
                    <span key={x} className="gr-chip" style={{ color: 'var(--ink-muted)' }}>
                      {x}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="gr-voice-grid">
              <div>
                <div style={label}>Words we use</div>
                <p style={{ fontSize: 13.5, lineHeight: 1.6, color: 'var(--ink-muted)', marginTop: 6 }}>
                  {d.wordsUse.join(' · ')}
                </p>
              </div>
              <div>
                <div style={label}>Words we avoid</div>
                <p style={{ fontSize: 13.5, lineHeight: 1.6, color: 'var(--ink-subtle)', marginTop: 6 }}>
                  {d.wordsAvoid.join(' · ') || 'Nothing yet'}
                </p>
              </div>
            </div>

            <div>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setEditing((e) => !e)}
              >
                {editing ? 'Done editing' : 'Edit the declaration'}
              </button>
            </div>
          </div>

          {/* how it measures */}
          <div className="gr-voice-grid">
            <Trait
              k="Sentence length"
              v={`${t.avgWords} words a post, between ${t.shortest} and ${t.longest}.`}
            />
            <Trait
              k="Pronouns"
              v={t.weVsI >= 1 ? `“We” ${t.weVsI}× as often as “I”.` : `“I” slightly ahead of “we”.`}
            />
            <Trait
              k="Questions"
              v={
                t.questions === 0
                  ? 'You never ask one. You tell.'
                  : `${t.questions} across ${t.posts} posts.`
              }
            />
            <Trait
              k="Hashtags"
              v={t.hashtags === 0 ? 'None. You do not bother.' : `${t.hashtags} in ${t.posts} posts.`}
            />
          </div>

          <div
            className="card"
            style={{
              padding: 'clamp(18px, 3vw, 22px)',
              display: 'flex',
              flexDirection: 'column',
              gap: 9,
            }}
          >
            <div style={label}>
              {t.source === 'ai' ? 'A post in your voice' : 'Your longest post, as the sample'}
            </div>
            <div className="prose" style={{ fontSize: 17, lineHeight: 1.5 }}>
              {t.sample}
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 2 }}>
            {inWorkspace ? (
              <a className="btn" href="/week">
                Done
              </a>
            ) : (
              <>
                <a className="btn" href="/pillars">
                  Looks right
                </a>
                <a className="btn-ghost" href="/reading">
                  Back
                </a>
              </>
            )}
          </div>
        </>
      )}
    </StepShell>
  )
}

function Trait({ k, v }: { k: string; v: string }) {
  return (
    <div
      className="card"
      style={{
        padding: '16px 18px',
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      <div style={label}>{k}</div>
      <div style={{ fontSize: 14, fontWeight: 500, lineHeight: 1.45 }}>{v}</div>
    </div>
  )
}

const h1: React.CSSProperties = {
  fontSize: 'clamp(28px, 3.4vw, 36px)',
  fontWeight: 600,
  letterSpacing: '-0.025em',
  lineHeight: 1.12,
}
const sub: React.CSSProperties = {
  fontSize: 15,
  lineHeight: 1.55,
  color: 'var(--ink-muted)',
  maxWidth: '58ch',
}
const label: React.CSSProperties = {
  fontSize: 11,
  fontWeight: 600,
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
  color: 'var(--ink-subtle)',
}
