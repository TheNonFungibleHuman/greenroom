import { NextResponse } from 'next/server'
import { fallbackLimit } from '@/lib/platforms'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 45

const ENDPOINT = 'https://api.deepseek.com/chat/completions'

type DraftCtx = {
  id: string
  service: string
  text: string
  dueAt: string
  pillar?: string
  hasImage?: boolean
}

/**
 * The conversation behind the thread.
 *
 * The model is given the week and the post in focus, and answers in one of two
 * shapes: a reply, or a reply plus a rewritten post. Keeping those separate means
 * a question ("which one needs a visual?") never silently rewrites anything.
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    message?: string
    focusId?: string
    drafts?: DraftCtx[]
    /** This week's review link, if one has been made. */
    link?: string
  }

  const message = (body.message ?? '').trim()
  if (!message) return NextResponse.json({ error: 'Say something first.' }, { status: 400 })

  const drafts = body.drafts ?? []
  const focus = drafts.find((d) => d.id === body.focusId) ?? drafts[0]

  // Questions about visuals are answered from the data, not by the model: it is a
  // fact about the week, and a fact should not be guessed.
  const missing = drafts.filter((d) => !d.hasImage)
  if (/visual|image|photo|picture|asset/i.test(message) && missing.length > 0) {
    const first = missing[0]
    const when = new Date(first.dueAt).toLocaleString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
    return NextResponse.json({
      reply: `${missing.length} of ${drafts.length} have no image yet. I would fix the one on ${when} first — ${first.service} is where a visual does the most work. Open any post and add one, or paste a URL.`,
      missing: missing.map((d) => d.id),
    })
  }

  const key = process.env.DEEPSEEK_API_KEY
  if (!key) {
    return NextResponse.json({
      reply:
        'I cannot rewrite without a model key, but you can edit any post directly — open it and press Edit.',
    })
  }

  const context = drafts
    .slice(0, 8)
    .map(
      (d) =>
        `- ${d.service}, ${new Date(d.dueAt).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}: ${d.text}`,
    )
    .join('\n')

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 35_000)

  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model: process.env.DEEPSEEK_MODEL ?? 'deepseek-flash',
        temperature: 0.6,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: `You are Greenroom, planning a week of social posts with a writer. Be brief and concrete — one or two sentences.

The week so far:
${context}

${focus ? `The post in focus is on ${focus.service} (limit ${fallbackLimit(focus.service)} characters):\n"${focus.text}"` : ''}
${
  body.link
    ? `\nThe permanent client review link for this account is ${body.link} . If asked about the link: there is one permanent link per account (customizable in Settings), it never expires, it updates automatically as posts are sent to review, and only sent posts appear on it. Never invent a different address.`
    : '\nNo posts have been sent to review yet. Sending a post to review updates the account’s single permanent client review link automatically.'
}

Answer with JSON: {"reply": "<what you say>", "text": "<the rewritten post, or null>"}.

Only set "text" when the user asked you to change, shorten, rewrite, or adapt the post in focus. When they ask a question or want advice, set "text" to null. When you do rewrite, stay inside the character limit, keep the writer's voice, and do not add hashtags or emoji.`,
          },
          { role: 'user', content: message },
        ],
      }),
    })

    if (!res.ok) {
      return NextResponse.json({ reply: 'The model did not answer. Try again in a moment.' })
    }

    const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> }
    const raw = json.choices?.[0]?.message?.content
    if (!raw) return NextResponse.json({ reply: 'The model did not answer. Try again in a moment.' })

    const parsed = JSON.parse(raw) as { reply?: string; text?: string | null }
    const revised = typeof parsed.text === 'string' && parsed.text.trim().length > 0 ? parsed.text.trim() : null

    return NextResponse.json({
      reply: parsed.reply?.trim() || (revised ? 'Rewritten. Here it is.' : 'Done.'),
      text: revised,
      draftId: revised ? focus?.id : undefined,
    })
  } catch {
    return NextResponse.json({ reply: 'That took too long. Try again, or edit the post directly.' })
  } finally {
    clearTimeout(timer)
  }
}
