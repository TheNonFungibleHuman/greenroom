'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Logo from '@/components/Logo'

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
}

export default function Voice() {
  const router = useRouter()
  const [t, setT] = useState<Traits | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    fetch('/api/voice', { cache: 'no-store' })
      .then(async (res) => {
        if (res.status === 401) return router.replace('/api/auth/refresh?next=/voice')
        const body = await res.json()
        if (!res.ok) throw new Error(body?.message ?? 'Could not read your writing.')
        if (!cancelled) setT(body as Traits)
      })
      .catch((e) => !cancelled && setError(e.message))
    return () => {
      cancelled = true
    }
  }, [router])

  return (
    <main style={shell}>
      <header style={head}>
        <Logo withWordmark size={24} wordmarkSize={19} />
        <span style={step}>Step 1 of 3</span>
      </header>

      <div style={center}>
        <div style={{ width: 720, display: 'flex', flexDirection: 'column', gap: 22 }}>
          <h1 style={h1}>This is how you sound.</h1>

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

          {!t && !error && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {[0, 1, 2, 3].map((i) => (
                <div key={i} style={{ height: 76, borderRadius: 12, background: 'var(--surface)', opacity: 1 - i * 0.15 }} />
              ))}
            </div>
          )}

          {t && (
            <>
              <p style={sub}>
                Measured from {t.posts} posts. If something reads wrong, fix it now — every draft
                after this leans on it.
              </p>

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
                <a className="btn" href="/pillars">
                  Looks right
                </a>
                <button className="btn-ghost" onClick={() => location.reload()}>
                  I'll do it myself
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </main>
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
const label: React.CSSProperties = { fontSize: 11.5, fontWeight: 600, color: 'var(--ink-subtle)' }
