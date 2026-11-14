import { NextResponse } from 'next/server'
import { BufferError } from '@/lib/buffer'
import { loadBrand } from '@/lib/data'
import { draftPost, type VoiceTraits } from '@/lib/ai'
import { fallbackLimit } from '@/lib/platforms'
import { pillarsFor, slotsForWeek, type AccountBrief, type Pillar } from '@/lib/seed'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

type Draft = {
  id: string
  channelId: string
  service: string
  channelName: string
  dueAt: string
  text: string
  pillar: string
  limit: number
  chars: number
  source: 'ai' | 'template'
}

/**
 * Plans one week: find the open slots, assign a pillar to each by the chosen mix,
 * then draft inside that channel's limit.
 *
 * The cap on slots is deliberate. Each draft is a model call, and the quota is
 * shared with every other user of the app, so the plan is bounded rather than
 * unbounded. Six covers a normal week on four channels.
 */
export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      weekOffset?: number
      mix?: Array<{ pillar: string; pct: number }>
      voice?: VoiceTraits
      recent?: string[]
      /** Edits made on the profile screen, which win over what was read. */
      brief?: Partial<AccountBrief>
      /** Edits made on the settings screen: channelId → day rules. */
      schedule?: Record<string, Array<{ day: string; paused: boolean; times: string[] }>>
    }

    const weekOffset = Math.max(0, Math.min(8, body.weekOffset ?? 0))
    const read = await loadBrand()

    // A person's own description of their account beats a model's reading of it.
    const brief: AccountBrief = body.brief
      ? {
          ...read.brief,
          ...body.brief,
          subjects: body.brief.subjects?.length ? body.brief.subjects : read.brief.subjects,
          avoids: body.brief.avoids ?? read.brief.avoids,
          source: 'seeded',
        }
      : read.brief

    // An edited schedule decides where the week's slots are, including for a brand
    // new account that had none.
    const brand = {
      ...read,
      brief,
      channels: body.schedule
        ? read.channels.map((c) =>
            body.schedule![c.id]?.length
              ? { ...c, postingSchedule: body.schedule![c.id] as typeof c.postingSchedule }
              : c,
          )
        : read.channels,
    }

    // Every open slot across every channel, flattened and ordered by time. Slots
    // that have already gone are dropped: planning "Monday 09:00" on a Thursday
    // produces a draft due in the past, which Buffer refuses and the calendar draws
    // in a day that has already happened.
    const now = Date.now()
    const allSlots = brand.channels
      .flatMap((c) =>
        slotsForWeek(c, weekOffset).map((at) => ({
          channel: c,
          at,
        })),
      )
      .filter((s) => s.at.getTime() > now)
      .sort((a, b) => a.at.getTime() - b.at.getTime())

    // Planning "the week" means spreading across the week, not filling the first
    // three days and leaving the rest empty. When there are more slots than we
    // will write, take an even sample so the plan has a shape.
    const CAP = 6
    const slots =
      allSlots.length <= CAP
        ? allSlots
        : Array.from({ length: CAP }, (_, i) => allSlots[Math.floor((i * allSlots.length) / CAP)])

    if (slots.length === 0) {
      return NextResponse.json({
        drafts: [] as Draft[],
        message: 'No open slots this week — every channel is paused or fully scheduled.',
      })
    }

    // A saved mix can outlive a change of account type, so it is filtered against
    // the pillars this account is actually allowed before it steers anything.
    const allowed = pillarsFor(brand.accountType)
    const mix = (body.mix ?? []).filter(
      (m) => m.pct > 0 && allowed.includes(m.pillar as Pillar),
    )
    const pillarPlan = buildPillarPlan(slots.length, mix, brand.posts.map((p) => p.pillar))
    // A different week is a different set of posts. Rotating both the subject order
    // and the slice of history the model reads is what stops week two repeating
    // week one word for word.
    const recent = body.recent?.length
      ? body.recent
      : brand.posts.slice((weekOffset * 5) % Math.max(1, brand.posts.length), (weekOffset * 5) % Math.max(1, brand.posts.length) + 12).map((p) => p.text)
    const voice: VoiceTraits =
      body.voice ?? {
        avgWords: 13,
        shortest: 5,
        longest: 22,
        weVsI: 3,
        hashtags: 0,
        questions: 0,
        sample: '',
        source: 'derived',
      }

    // Drafts written so far in this plan. The second batch sees the first, so a
    // week cannot repeat itself just because the calls ran in parallel.
    const written: string[] = []

    const drafts = await mapLimit(slots, 3, async (slot, i) => {
      const pillar = (pillarPlan[i] ?? 'Educational') as Pillar
      const limit = fallbackLimit(slot.channel.service)
      // Each slot gets its own subject, rotated through the brief and shifted by the
      // week, so a six-post week cannot say one thing and two weeks cannot say the same six.
      const subjects = brand.brief.subjects
      const subject = subjects.length
        ? subjects[(i + weekOffset * 2) % subjects.length]
        : undefined
      const when = slot.at.toLocaleDateString('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'short',
        // The model writes for the slot in the channel's own time, not the server's.
        timeZone: slot.channel.timezone,
      })
      const { text, source } = await draftPost({
        pillar,
        service: slot.channel.service,
        limit,
        voice,
        // The account's subject and audience, so the post is about something.
        brief: brand.brief,
        subject,
        recent: [...written, ...recent],
        when,
        variant: pillarPlan.slice(0, i).filter((p) => p === pillar).length,
      })
      written.push(text)
      return {
        id: `draft-${weekOffset}-${i}`,
        channelId: slot.channel.id,
        service: slot.channel.service,
        channelName: slot.channel.name,
        dueAt: slot.at.toISOString(),
        text,
        pillar,
        limit,
        chars: text.length,
        source,
      } satisfies Draft
    })

    return NextResponse.json({ drafts, mode: brand.mode, brief: brand.brief, orgName: brand.orgName })
  } catch (err) {
    if (err instanceof BufferError) {
      const status = err.code === 'TOKEN_EXPIRED' || err.code === 'UNAUTHORIZED' ? 401 : 502
      return NextResponse.json({ error: err.code, message: err.message }, { status })
    }
    return NextResponse.json(
      { error: 'UNEXPECTED', message: 'Greenroom could not plan this week.' },
      { status: 500 },
    )
  }
}

/**
 * Runs `fn` over `items` with at most `limit` in flight. Six parallel model calls
 * were timing out and silently falling back to templates; three keeps the whole
 * plan on the model without hammering it.
 */
async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T, i: number) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length)
  let next = 0
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    for (;;) {
      const i = next++
      if (i >= items.length) return
      out[i] = await fn(items[i], i)
    }
  })
  await Promise.all(workers)
  return out
}

/**
 * Turns a mix into a per-slot pillar list. The remainder is filled from the
 * writer's own most-used pillar so the week never drifts away from what they
 * actually write, even when the mix does not divide evenly.
 */
function buildPillarPlan(n: number, mix: Array<{ pillar: string; pct: number }>, own: Pillar[]): string[] {
  const out: string[] = []
  if (mix.length === 0) {
    // No mix chosen, so follow the account's own proportions rather than its single
    // most-used pillar. A week of four Opinions reads as one note held down.
    const counts = new Map<string, number>()
    own.forEach((p) => counts.set(p, (counts.get(p) ?? 0) + 1))
    const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1])
    if (ranked.length === 0) return Array.from({ length: n }, () => 'Educational')

    const cycle: string[] = []
    for (const [pillar, count] of ranked) {
      const slots = Math.max(1, Math.round(count / 4))
      for (let i = 0; i < slots; i++) cycle.push(pillar)
    }
    for (let i = 0; i < n; i++) out.push(cycle[i % cycle.length])
    return out
  }

  const budget = mix.map((m) => ({ pillar: m.pillar, left: Math.round((m.pct / 100) * n) }))
  for (const b of budget) for (let i = 0; i < b.left; i++) out.push(b.pillar)
  const filler = budget.sort((a, b) => b.left - a.left)[0]?.pillar ?? 'Educational'
  while (out.length < n) out.push(filler)
  return out.slice(0, n)
}
