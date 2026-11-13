'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import StepShell from '@/components/StepShell'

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
        if (res.status === 401) return router.replace('/api/auth/refresh?next=/voice')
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
  }

  const d = draft

  return (
    <StepShell step="Step 1 of 3" width={760}>
          <div>
            <h1 style={h1}>This is how you sound.</h1>
            {t && (
              <p style={{ ...sub, marginTop: 10 }}>
                Read from {t.posts} posts. Edit anything that is wrong — every draft after this leans
                on it.
              </p>
            )}
          </div>

          {error && (
            <>
              <p style={{ ...sub, color: 'var(--stop)' }}>{error}</p>
              <div>
                <button className="btn" onClick={() => location.reload()}>
                  Try again
                </button>
              </div>
            </>
          )}

          {/* skeleton — the page pauses on a real request, so it holds the shape */}
          {!t && !error && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} aria-hidden>
              <div className="skeleton" style={{ height: 96, borderRadius: 14 }} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="skeleton" style={{ height: 76, borderRadius: 12 }} />
                ))}
              </div>
              <div className="skeleton" style={{ height: 120, borderRadius: 14 }} />
            </div>
          )}

          {t && d && (
            <>
              {/* the declaration */}
              <div className="card" style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div>
                  <div style={label}>What this account is for</div>
                  {editing ? (
                    <input
                      value={d.goal}
                      onChange={(e) => save({ ...d, goal: e.target.value })}
                      style={{ ...field, marginTop: 7, fontSize: 17, fontFamily: 'var(--font-prose)' }}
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
                      value={d.summary}
                      onChange={(e) => save({ ...d, summary: e.target.value })}
                      rows={2}
                      style={{ ...field, marginTop: 7, resize: 'vertical', fontFamily: 'var(--font-prose)', lineHeight: 1.5 }}
                      aria-label="Summary"
                    />
                  ) : (
                    <p style={{ fontSize: 14.5, lineHeight: 1.55, color: 'var(--ink-muted)', marginTop: 5 }}>
                      {d.summary}
                    </p>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <div>
                    <div style={label}>Who we are</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 7 }}>
                      {d.weAre.map((x) => (
                        <span key={x} style={chip}>
                          {x}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div style={label}>Who we are not</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 7 }}>
                      {d.weArent.map((x) => (
                        <span key={x} style={{ ...chip, color: 'var(--ink-subtle)' }}>
                          {x}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <div>
                    <div style={label}>Words we use</div>
                    <p style={{ fontSize: 13, lineHeight: 1.6, color: 'var(--ink-muted)', marginTop: 6 }}>
                      {d.wordsUse.join(' · ')}
                    </p>
                  </div>
                  <div>
                    <div style={label}>Words we avoid</div>
                    <p style={{ fontSize: 13, lineHeight: 1.6, color: 'var(--ink-subtle)', marginTop: 6 }}>
                      {d.wordsAvoid.join(' · ') || 'Nothing yet'}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setEditing((e) => !e)}
                  style={{
                    alignSelf: 'flex-start',
                    background: 'none',
                    border: 0,
                    color: 'var(--accent)',
                    fontSize: 12.5,
                    fontWeight: 600,
                    padding: 0,
                  }}
                >
                  {editing ? 'Done editing' : 'Edit the declaration'}
                </button>
              </div>

              {/* how it measures */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <Trait k="Sentence length" v={`${t.avgWords} words a post, between ${t.shortest} and ${t.longest}.`} />
                <Trait
                  k="Pronouns"
                  v={t.weVsI >= 1 ? `“We” ${t.weVsI}× as often as “I”.` : `“I” slightly ahead of “we”.`}
                />
                <Trait k="Questions" v={t.questions === 0 ? 'You never ask one. You tell.' : `${t.questions} across ${t.posts} posts.`} />
                <Trait k="Hashtags" v={t.hashtags === 0 ? 'None. You do not bother.' : `${t.hashtags} in ${t.posts} posts.`} />
              </div>

              <div className="card" style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: 9 }}>
                <div style={label}>
                  {t.source === 'ai' ? 'A post in your voice' : 'Your longest post, as the sample'}
                </div>
                <div className="prose" style={{ fontSize: 17, lineHeight: 1.5 }}>
                  {t.sample}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: 2 }}>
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
    <div className="card" style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 5 }}>
      <div style={label}>{k}</div>
      <div style={{ fontSize: 14, fontWeight: 500, lineHeight: 1.45 }}>{v}</div>
    </div>
  )
}

const shell: React.CSSProperties = {
  minHeight: '100svh',
  display: 'flex',
  flexDirection: 'column',
  padding: '28px 36px',
}
const head: React.CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' }
const step: React.CSSProperties = { fontSize: 12.5, color: 'var(--ink-subtle)' }
const center: React.CSSProperties = { flex: 1, display: 'grid', placeItems: 'center', padding: '20px 0' }
const h1: React.CSSProperties = { fontSize: 'clamp(30px, 3.4vw, 38px)', fontWeight: 600, letterSpacing: '-0.035em', lineHeight: 1.1 }
const sub: React.CSSProperties = { fontSize: 15, lineHeight: 1.55, color: 'var(--ink-muted)', maxWidth: '58ch' }
const label: React.CSSProperties = {
  fontSize: 10.5,
  fontWeight: 700,
  letterSpacing: '.08em',
  textTransform: 'uppercase',
  color: 'var(--ink-subtle)',
}
const chip: React.CSSProperties = {
  fontSize: 12,
  fontWeight: 500,
  color: 'var(--ink-muted)',
  background: 'var(--surface-2)',
  borderRadius: 100,
  padding: '4px 11px',
}
const field: React.CSSProperties = {
  width: '100%',
  background: 'var(--surface-2)',
  border: '1px solid var(--line)',
  borderRadius: 8,
  padding: '9px 11px',
  fontSize: 14,
  color: 'var(--ink)',
  outline: 'none',
}
