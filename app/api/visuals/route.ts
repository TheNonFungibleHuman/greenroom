import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 30

const ENDPOINT = 'https://api.deepseek.com/chat/completions'

/**
 * Three concrete shots for one post.
 *
 * The point is that they are shots, not moods: "a phone on a kitchen counter next
 * to a payslip" is something a person can go and take, while "finance vibes" is
 * something they can only fail to find. If the model is unavailable the route says
 * so rather than inventing three vague ones.
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    text?: string
    service?: string
    brief?: { kind?: string; audience?: string; subjects?: string[] }
  }

  const text = (body.text ?? '').trim()
  if (!text) return NextResponse.json({ ideas: [] })

  const key = process.env.DEEPSEEK_API_KEY
  if (!key) return NextResponse.json({ ideas: [], unavailable: true })

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 22_000)

  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model: process.env.DEEPSEEK_MODEL ?? 'deepseek-flash',
        temperature: 0.8,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: `You suggest photographs for a social post.

Reply with JSON only: {"ideas":["...","...","..."]}

Each idea is a concrete shot someone could actually take or find today — a subject, a setting, a framing. Under 12 words. No moods, no adjectives like "vibrant" or "engaging", no stock-photo clichés, no text overlays.

${body.brief?.kind ? `The account is ${body.brief.kind}, for ${body.brief.audience ?? 'its audience'}.` : ''}
${body.service ? `It will post on ${body.service}.` : ''}

Three ideas that differ from each other: one literal, one oblique, one human.`,
          },
          { role: 'user', content: text },
        ],
      }),
    })

    if (!res.ok) return NextResponse.json({ ideas: [] })
    const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> }
    const raw = json.choices?.[0]?.message?.content
    if (!raw) return NextResponse.json({ ideas: [] })

    const parsed = JSON.parse(raw) as { ideas?: unknown }
    const ideas = Array.isArray(parsed.ideas)
      ? parsed.ideas.map(String).map((s) => s.trim()).filter(Boolean).slice(0, 3)
      : []
    return NextResponse.json({ ideas })
  } catch {
    return NextResponse.json({ ideas: [] })
  } finally {
    clearTimeout(timer)
  }
}
