import type { AccountBrief, Pillar } from './seed'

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

/* ---------- account brief ---------- */

/**
 * Reads what an account is about, from its own posts.
 *
 * Voice answers "how does this sound". The brief answers "what is this and who is
 * it for", which is the question that decides whether a post about pensions is
 * right and a post about productivity is wrong. Both go into drafting; the brief
 * goes first.
 */
export async function describeAccount(texts: string[]): Promise<AccountBrief | null> {
  if (texts.length < 5) return null

  const raw = await chat(
    [
      {
        role: 'system',
        content: `You read a social account and describe what it is, from its posts alone.

Reply with JSON only, shaped exactly:
{"kind":"a <noun phrase>","audience":"<who it talks to, specific enough to argue with>","subjects":["<what it is actually about>"],"avoids":["<what it never does>"],"summary":"<one sentence the owner would recognise>","goal":"<one complete sentence: who this is for and what changes for them>"}

Rules: "kind" is a noun phrase with an article, like "a personal finance creator" or "a small travel agency". Subjects are topics, not adjectives. Avoids is the negative space that makes the account recognisable. No marketing adjectives anywhere. Never invent a name, a brand or a location that the posts do not contain. "goal" must be a whole sentence ending in a full stop that says what the account is FOR — a purpose somebody could disagree with, not a fragment or a slogan.`,
      },
      { role: 'user', content: texts.slice(0, 30).join('\n\n') },
    ],
    true,
    30_000,
  )

  if (!raw) return null
  try {
    const p = JSON.parse(raw) as Partial<AccountBrief>
    if (!p.kind || !p.audience || !Array.isArray(p.subjects) || p.subjects.length === 0) return null
    const subjects = p.subjects.map(String).filter(Boolean).slice(0, 5)
    // A purpose, not a fragment. The prompt never used to ask for one, so every account
    // fell through to the same slogan and the heading promised something it never gave.
    // A bare phrase still gets replaced with one built from what we do know.
    const goalRaw = String(p.goal ?? '').trim()
    const goal =
      goalRaw.length >= 15 && /[.!?]$/.test(goalRaw)
        ? goalRaw
        : `to help ${p.audience} with ${subjects[0] ?? 'what it already posts about'}.`
    return {
      kind: String(p.kind).trim(),
      audience: String(p.audience).trim(),
      subjects,
      avoids: Array.isArray(p.avoids) ? p.avoids.map(String).filter(Boolean).slice(0, 5) : [],
      summary: String(p.summary ?? '').trim() || `${p.kind} for ${p.audience}.`,
      goal,
      source: 'ai',
    }
  } catch {
    return null
  }
}

/* ---------- drafting ---------- */

export type DraftRequest = {
  pillar: Pillar
  service: string
  limit: number
  voice: VoiceTraits
  /** What the account is about. Goes into the prompt before the voice. */
  brief: AccountBrief
  /** The one subject this slot must cover, rotated so a week never says one thing six times. */
  subject?: string
  recent: string[]
  when: string
  /** Rotates the fallback so two slots on the same pillar never read identically. */
  variant?: number
}

/**
 * What each pillar is actually for.
 *
 * A pillar is the job the audience hires the content to do, not a topic — "blog
 * posts" is not a pillar, "teach me one thing I can use today so I trust you know
 * your craft" is. Writing the job in the prompt is what makes the four shapes
 * genuinely different instead of four labels on the same post.
 */
const PILLAR_BRIEF: Record<Pillar, string> = {
  Educational:
    'The reader hires this to learn one thing they can use today, and to judge whether you know your craft. Teach a single rule that has an edge to it — a number, a threshold, a test they can apply. "One blank day per five days of travel" is a rule. "Slowing down matters" is not. The reader should finish able to repeat the rule, and slightly surprised by it.',
  Product:
    'The reader hires this to see that the thing actually works. Never describe a feature or a benefit in the abstract — show a specific change to a specific trip or customer, with the before and the after. "One family moved from August to late October; we cut the 2pm indoor hours and added the tile museum on the wet day" is a product post. "We make travel better" is an advert and will be ignored.',
  Opinion:
    'The reader hires this to test their own view against someone with a stake. Take a position a reasonable person could argue with, state it in the first clause, and give the one reason that makes it defensible. The reason must be concrete — a cost, a season, a number of nights — not a sentiment.',
  Personal:
    'The reader hires this to feel there is a person here. One specific moment — a time, a place, a detail that only happened once. No moral at the end; the detail carries it.',
}

/**
 * Drafts one post for one slot. The channel and the limit are passed in, so the
 * model writes inside the real constraint instead of being trimmed afterwards —
 * a post that has to be cut was written for the wrong network.
 */
export async function draftPost(req: DraftRequest): Promise<{ text: string; source: 'ai' | 'template' }> {
  const { brief } = req
  const ask = () =>
    chat(
      [
        {
          role: 'system',
          content: `You write one social post.

The test it has to pass: a reader who follows this account could not tell it was written by a stranger, and could repeat the specific thing it said to someone an hour later.

THE ACCOUNT: ${brief.summary}
It is ${brief.kind}. It is for ${brief.audience}.
It is about: ${brief.subjects.join('; ')}.
It exists to: ${brief.goal}
It never does: ${brief.avoids.join('; ') || 'nothing in particular'}.

PILLAR — ${req.pillar}: ${PILLAR_BRIEF[req.pillar]}

RULES FOR EVERY POST

The swap test: if a competitor could have posted this word for word, rewrite it. Every post must contain something only this account could say — a place they went, a number they measured, a decision they made, a thing they stopped doing.

Specificity, every two or three sentences: a number, a name, a place, a date, a price, a real decision. "Some issues" and "a few options" are the sound of a post that will not be read.

- The first line decides whether the rest is read. It must carry the whole idea.
- On LinkedIn only the first 210 characters show before "see more", so the hook has to land inside that.
- Open with a specific fact, a moment, a number, or a position.
- Never open with a preamble. These kill a post: "In today's...", "I wanted to share...", "Excited to announce...", "Here is what I learned", "Let that sink in", or a rhetorical question.
- Do not open with "We" or "Our". The reader does not yet care who you are — earn it with the first line, then use "we".
- One idea. If the post needs "and also", it is two posts.
- Concrete nouns, active verbs. No abstraction standing in for a fact.
- No hashtags. No emoji.
- Do not summarise at the end. Stop on the strongest line.
- Vary sentence length. Short sentences land.
- Break the line every two or three sentences on LinkedIn; a wall of text gets skipped.
- Never exceed ${req.limit} characters. Reply with the post text only.`,
        },
        {
          role: 'user',
          content: `Voice: average ${req.voice.avgWords} words per post, "we" far more than "I", almost no hashtags.

Recent posts, for voice only — do not repeat them, and do not write another post about what they are about:
${req.recent.slice(0, 8).join('\n')}

${req.subject ? `This post is about: ${req.subject}. Stay on that subject; do not drift to another one.` : ''}

Write one ${req.pillar} post for ${req.service}, for ${req.when}.`,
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

/**
 * The fallback when the model is unavailable. It still writes about the account's
 * actual subjects, because a template that could belong to any account is the
 * thing the brief exists to prevent.
 */
function template(req: DraftRequest): string {
  const s = req.brief.subjects
  const a = s[0] ?? 'the work'
  const b = s[1] ?? a
  const options: Record<Pillar, string[]> = {
    Educational: [
      `One thing about ${a} that took years to learn: the boring version works.`,
      `The short version of ${b}: do the smaller thing first, then do it again.`,
      `What we stopped doing with ${a} mattered more than what we started.`,
    ],
    Product: [
      `New this week: a shorter way to handle ${a}. Fewer steps, same result.`,
      `We removed a step from ${b}. It turned out to be the step people skipped anyway.`,
    ],
    Personal: [
      `Spent the morning on ${a}. Nobody will see this part and it is the part that matters.`,
      `A quiet afternoon on ${b}, and one thing finally made sense.`,
    ],
    Opinion: [
      `Most advice about ${a} is written by people who never had to do it on a normal income.`,
      `${b[0]?.toUpperCase()}${b.slice(1)} is not a personality. It is a decision you make twice a year.`,
    ],
  }
  const pick = options[req.pillar]
  const i = Math.abs(req.variant ?? 0) % pick.length
  return pick[i].slice(0, req.limit)
}
