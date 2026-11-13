import { NextResponse } from 'next/server'
import { fallbackLimit, platform } from '@/lib/platforms'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

const ENDPOINT = 'https://api.deepseek.com/chat/completions'

/**
 * The same post, fitted to each channel.
 *
 * Picking two networks and pasting one text is the thing a good social manager
 * would never do: a 280-character network and a 3,000-character one want different
 * sentences, not the same one trimmed. This rewrites per channel rather than
 * cutting, and it is only offered when more than one channel is selected, because
 * a single channel needs no adaptation.
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    text?: string
    channels?: Array<{ id: string; service: string }>
    brief?: { kind?: string; audience?: string; goal?: string }
  }

  const text = (body.text ?? '').trim()
  const channels = body.channels ?? []
  if (!text || channels.length === 0) {
    return NextResponse.json({ adapted: [] })
  }

  const key = process.env.DEEPSEEK_API_KEY
  if (!key) {
    // No model: trim to each limit rather than pretending to rewrite.
    return NextResponse.json({
      adapted: channels.map((c) => ({
        channelId: c.id,
        text: text.slice(0, fallbackLimit(c.service)),
      })),
      degraded: true,
    })
  }

  const list = channels
    .map((c) => `- ${platform(c.service).label} (id ${c.id}), max ${fallbackLimit(c.service)} characters`)
    .join('\n')

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 50_000)

  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model: process.env.DEEPSEEK_MODEL ?? 'deepseek-flash',
        temperature: 0.5,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: `You adapt one social post for several networks.

Reply with JSON only: {"adapted":[{"channelId":"...","text":"..."}]}

Rules:
- Same idea and the same facts in every version. Do not invent a number, a place or a claim that is not in the original.
- Rewrite for the network, do not just cut. A short network gets a sharper, shorter sentence; a long one can carry the detail.
- Respect each character limit exactly.
- Keep the account's voice: ${body.brief?.kind ?? 'an account'} for ${body.brief?.audience ?? 'its audience'}.
- No hashtags, no emoji, no preamble.

Networks:
${list}`,
          },
          { role: 'user', content: text },
        ],
      }),
    })

    if (!res.ok) {
      return NextResponse.json({
        adapted: channels.map((c) => ({ channelId: c.id, text: text.slice(0, fallbackLimit(c.service)) })),
        degraded: true,
      })
    }

    const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> }
    const raw = json.choices?.[0]?.message?.content
    if (!raw) return NextResponse.json({ adapted: [], degraded: true })

    const parsed = JSON.parse(raw) as { adapted?: Array<{ channelId?: string; text?: string }> }
    const byId = new Map((parsed.adapted ?? []).map((a) => [a.channelId ?? '', a.text ?? '']))

    const adapted = channels.map((c) => {
      const t = (byId.get(c.id) ?? '').trim()
      return { channelId: c.id, text: t.length > 0 ? t.slice(0, fallbackLimit(c.service)) : text }
    })

    return NextResponse.json({ adapted })
  } catch {
    return NextResponse.json({
      adapted: channels.map((c) => ({ channelId: c.id, text: text.slice(0, fallbackLimit(c.service)) })),
      degraded: true,
    })
  } finally {
    clearTimeout(timer)
  }
}
