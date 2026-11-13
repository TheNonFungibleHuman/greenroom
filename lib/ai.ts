import type { Pillar } from './seed'

const ENDPOINT = 'https://api.deepseek.com/chat/completions'
const MODEL = process.env.DEEPSEEK_MODEL ?? 'deepseek-flash'

export function aiAvailable(): boolean {
  return Boolean(process.env.DEEPSEEK_API_KEY)
}

type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string }

/**
 * One call, one job. DeepSeek speaks the OpenAI-compatible shape, so this stays a
 * plain fetch rather than a client library. A failure returns null and the caller
 * falls back to a labelled heuristic — generation must never be the reason a
 * screen is blank.
 */
async function chat(messages: ChatMessage[], json = false, timeoutMs = 25_000): Promise<string | null> {
  const key = process.env.DEEPSEEK_API_KEY
  if (!key) return null

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: MODEL,
        messages,
        temperature: 0.7,
        ...(json ? { response_format: { type: 'json_object' } } : {}),
      }),
      signal: controller.signal,
    })
    if (!res.ok) return null
    const body = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> }
    return body.choices?.[0]?.message?.content ?? null
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

/* ---------- pillars ---------- */

const KEYWORDS: Record<Pillar, string[]> = {
  Educational: ['learn', 'how', 'why', 'guide', 'lesson', 'taught', 'explain', 'three things', 'process', 'tip'],
  Product: ['shipped', 'ship', 'launch', 'feature', 'release', 'built', 'button', 'onboarding', 'version'],
  Personal: ['we', 'our', 'desk', 'behind', 'coffee', 'morning', 'client', 'studio', 'team', 'week'],
  Opinion: ['should', 'nobody', 'most', 'unpopular', 'best', 'never', 'always', 'problem', 'think'],
}

export function heuristicPillar(text: string): Pillar {
  const t = text.toLowerCase()
  let best: Pillar = 'Educational'
  let score = -1
  for (const [pillar, words] of Object.entries(KEYWORDS) as Array<[Pillar, string[]]>) {
    const s = words.reduce((n, w) => (t.includes(w) ? n + 1 : n), 0)
    if (s > score) {
      score = s
      best = pillar
    }
  }
  return best
}

/**
 * Classifies a batch of posts into pillars. Batched on purpose: one call for the
 * whole history rather than one per post, which matters when the quota is shared
 * with everyone using the app.
 */
export async function classifyPillars(texts: string[]): Promise<Pillar[] | null> {
  if (texts.length === 0) return []
  const sample = texts.slice(0, 40)
  const numbered = sample.map((t, i) => `${i + 1}. ${t}`).join('\n')

  const raw = await chat(
    [
      {
        role: 'system',
        content:
          'You classify social posts into exactly one of four content pillars: Educational, Product, Personal, Opinion. Reply with JSON only, shaped {"pillars":["Educational","Product",...]} with one entry per input line, in order.',
      },
      { role: 'user', content: numbered },
    ],
    true,
  )

  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as { pillars?: string[] }
    if (!parsed.pillars || parsed.pillars.length !== sample.length) return null
    return parsed.pillars.map((p) => {
      const clean = p.trim().toLowerCase()
      if (clean.startsWith('edu')) return 'Educational' as Pillar
      if (clean.startsWith('prod')) return 'Product' as Pillar
      if (clean.startsWith('pers')) return 'Personal' as Pillar
      return 'Opinion' as Pillar
    })
  } catch {
    return null
  }
}

/* ---------- voice ---------- */

export type VoiceTraits = {
  avgWords: number
  shortest: number
  longest: number
  weVsI: number
  hashtags: number
  questions: number
  sample: string
  source: 'ai' | 'derived'
}

/**
 * Voice traits are measured, not guessed — the numbers come from the real posts.
 * Only the sample sentence is generated, and if generation is unavailable the
 * longest real post stands in rather than a fabricated one.
 */
export async function describeVoice(texts: string[]): Promise<VoiceTraits> {
  const words = texts.map((t) => t.trim().split(/\s+/).filter(Boolean).length)
  const avgWords = words.length ? Math.round(words.reduce((a, b) => a + b, 0) / words.length) : 0
  const joined = texts.join(' ').toLowerCase()
  const count = (re: RegExp) => (joined.match(re) ?? []).length

  const we = count(/\bwe\b/g) + count(/\bour\b/g)
  const i = count(/\bi\b/g) + count(/\bmy\b/g)
  const base: Omit<VoiceTraits, 'sample' | 'source'> = {
    avgWords,
    shortest: words.length ? Math.min(...words) : 0,
    longest: words.length ? Math.max(...words) : 0,
    weVsI: i === 0 ? we : Math.round((we / i) * 10) / 10,
    hashtags: count(/#\w+/g),
    questions: count(/\?/g),
  }

  const sample = await chat(
    [
      {
        role: 'system',
        content:
          'You imitate a writer’s voice exactly. Given a set of their posts, write ONE new post in the same voice, on a new topic, under 45 words. Reply with the post only — no quotes, no preamble.',
      },
      { role: 'user', content: texts.slice(0, 20).join('\n\n') },
    ],
    false,
    20_000,
  )

  if (sample && sample.trim().length > 20) {
    return { ...base, sample: sample.trim().replace(/^["']|["']$/g, ''), source: 'ai' }
  }

  const longest = texts.reduce((a, b) => (b.length > a.length ? b : a), texts[0] ?? '')
  return { ...base, sample: longest, source: 'derived' }
}

/* ---------- drafting ---------- */

export type DraftRequest = {
  pillar: Pillar
  service: string
  limit: number
  voice: VoiceTraits
  recent: string[]
  when: string
  /** Rotates the fallback so two slots on the same pillar never read identically. */
  variant?: number
}

/**
 * Drafts one post for one slot. The channel and the limit are passed in, so the
 * model writes inside the real constraint instead of being trimmed afterwards —
 * a post that has to be cut was written for the wrong network.
 */
export async function draftPost(req: DraftRequest): Promise<{ text: string; source: 'ai' | 'template' }> {
  const ask = () =>
    chat(
      [
        {
          role: 'system',
          content: `You write social posts in a specific voice. Rules: write for ${req.service}, never exceed ${req.limit} characters, no hashtags, no emoji, no marketing throat-clearing. Reply with the post text only.`,
        },
        {
          role: 'user',
          content: `Voice: average ${req.voice.avgWords} words per post, "we" far more than "I", almost no hashtags.\n\nRecent posts:\n${req.recent
            .slice(0, 8)
            .join('\n')}\n\nWrite one ${req.pillar} post for ${req.service}, for ${req.when}.`,
        },
      ],
      false,
      25_000,
    )

  // One retry: these calls run a few at a time and a single timeout should not
  // cost the writer a slot.
  for (let attempt = 0; attempt < 2; attempt++) {
    const raw = await ask()
    if (raw && raw.trim().length > 10) {
      const clean = raw.trim().replace(/^["']|["']$/g, '')
      return { text: clean.slice(0, req.limit), source: 'ai' }
    }
  }

  return { text: template(req), source: 'template' }
}

function template(req: DraftRequest): string {
  const options: Record<Pillar, string[]> = {
    Educational: [
      'Three things we learned this week, and the one that actually changed how we work.',
      'The short version of what we figured out: do the smaller thing first.',
      'What we stopped doing this quarter mattered more than what we started.',
    ],
    Product: [
      'Shipped: a smaller thing than last time, which is why it landed.',
      'The new version removes a setting nobody used. Fewer places to get lost.',
    ],
    Personal: [
      'The desk at 7am, before anyone asks for anything.',
      'We blocked out an afternoon for nothing in particular. It turned out to be the useful one.',
    ],
    Opinion: [
      'Most content calendars are fiction written on a Sunday.',
      'Approval is not bureaucracy. It is the moment someone owns it.',
    ],
  }
  const pick = options[req.pillar]
  const i = Math.abs(req.variant ?? 0) % pick.length
  return pick[i].slice(0, req.limit)
}
