import { NextResponse } from 'next/server'
import { fireWebhook, readNotifySettings, saveNotifySettings, sessionIsClient, sessionOrg } from '@/lib/notifs'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  // Only a client account ever receives a note, so only a client account is offered a
  // webhook to receive it on.
  if (!(await sessionIsClient())) return NextResponse.json({ webhookUrl: '', enabled: false, client: false })

  const orgId = await sessionOrg()
  if (!orgId) return NextResponse.json({ webhookUrl: '', enabled: false, client: true })
  return NextResponse.json({ ...(await readNotifySettings(orgId)), client: true })
}

export async function POST(req: Request) {
  // Only a client account is ever offered webhook settings, so only a client account may
  // change them — matching GET above.
  if (!(await sessionIsClient())) {
    return NextResponse.json(
      { error: 'Notifications are available for client accounts.' },
      { status: 403 },
    )
  }

  const orgId = await sessionOrg()
  if (!orgId) return NextResponse.json({ ok: false, reason: 'no-account' })

  const body = (await req.json().catch(() => ({}))) as {
    webhookUrl?: string
    enabled?: boolean
    test?: boolean
  }

  const current = await readNotifySettings(orgId)
  const webhookUrl = typeof body.webhookUrl === 'string' ? body.webhookUrl.trim() : current.webhookUrl
  const enabled = typeof body.enabled === 'boolean' ? body.enabled : current.enabled

  // A URL that cannot be parsed would fail on every alert, so refuse it now rather than
  // accept a setting that silently never fires.
  if (webhookUrl) {
    try {
      const u = new URL(webhookUrl)
      if (u.protocol !== 'https:') throw new Error('https only')
    } catch {
      return NextResponse.json(
        { ok: false, message: 'That does not look like an https webhook URL.' },
        { status: 400 },
      )
    }
  }

  const saved = await saveNotifySettings(orgId, { webhookUrl, enabled: enabled && !!webhookUrl })

  if (body.test) {
    if (!saved.webhookUrl) {
      return NextResponse.json({ ok: false, message: 'Add a webhook URL first.' }, { status: 400 })
    }
    const sent = await fireWebhook(
      saved.webhookUrl,
      'Greenroom is connected. Client notes and approvals will arrive here.',
    )
    return NextResponse.json({
      ok: true,
      saved,
      testSent: sent,
      message: sent ? 'Sent — check the channel.' : 'Saved, but the test message did not go through.',
    })
  }

  return NextResponse.json({ ok: true, saved })
}
