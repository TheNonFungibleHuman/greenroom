import { NextResponse } from 'next/server'
import { readAccount } from '@/lib/accounts'
import { readOrg } from '@/lib/data'
import {
  POST_EVENT_KINDS,
  POST_EVENT_ROLES,
  appendAuditEvent,
  demoAuditForAccount,
  readAuditForOwner,
  type PostEventKind,
  type PostEventRole,
} from '@/lib/audit'
import { addDemoAuditEvent } from '@/lib/demo-share'
import { getSession } from '@/lib/session'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const KINDS = new Set<string>(POST_EVENT_KINDS)
const ROLES = new Set<string>(POST_EVENT_ROLES)
/** Roles the owner's own surfaces may claim; a client event comes through the link. */
const OWNER_ROLES = new Set<string>(['owner', 'ai', 'system'])

/**
 * The owner's per-post history.
 *
 * `GET` answers the whole log for whatever account is signed in — demo or real — and
 * `POST` appends one event. Clients cannot write here: their comments and approvals
 * are filed by the review route, against the share, which is the only credential
 * they hold.
 */
export async function GET() {
  const session = await getSession()

  if (session.mode === 'demo') {
    return NextResponse.json({
      ok: true,
      events: demoAuditForAccount(session.accountType ?? 'personal'),
      demo: true,
    })
  }

  // Sessions minted before the organisation was stored still hold a valid token, so
  // ask Buffer who they are rather than answering a signed-in person with a 401.
  const orgId =
    session.orgId ?? (await readOrg().catch(() => null))?.orgId ?? null
  if (!orgId) {
    return NextResponse.json({ ok: false, error: 'Not signed in.' }, { status: 401 })
  }

  // The organisation's name is what derives its permanent share id, and the client's
  // comments live on that share. `session.orgName` is not always present, so the
  // stored account is the cheap place to find it — no Buffer request.
  const orgName =
    session.orgName ?? (await readAccount(orgId).catch(() => null))?.orgName ?? null

  return NextResponse.json({
    ok: true,
    events: await readAuditForOwner(orgId, orgName),
    demo: false,
  })
}

export async function POST(req: Request) {
  const session = await getSession()
  const body = (await req.json().catch(() => ({}))) as {
    postId?: unknown
    kind?: unknown
    actor?: unknown
    actorRole?: unknown
    detail?: unknown
    at?: unknown
  }

  const postId = typeof body.postId === 'string' ? body.postId.trim() : ''
  const kind = typeof body.kind === 'string' ? body.kind : ''
  const actor = typeof body.actor === 'string' ? body.actor.trim() : ''
  const actorRole = typeof body.actorRole === 'string' ? body.actorRole : ''
  const detail = typeof body.detail === 'string' ? body.detail : undefined
  const at =
    typeof body.at === 'string' && Number.isFinite(Date.parse(body.at)) ? body.at : undefined

  if (!postId) return NextResponse.json({ ok: false, error: 'postId is required.' }, { status: 400 })
  if (!KINDS.has(kind)) {
    return NextResponse.json(
      { ok: false, error: `kind must be one of: ${POST_EVENT_KINDS.join(', ')}.` },
      { status: 400 },
    )
  }
  if (!actor) return NextResponse.json({ ok: false, error: 'actor is required.' }, { status: 400 })
  if (!ROLES.has(actorRole) || !OWNER_ROLES.has(actorRole)) {
    return NextResponse.json(
      { ok: false, error: 'actorRole must be owner, ai or system here.' },
      { status: 400 },
    )
  }

  const input = {
    postId,
    kind: kind as PostEventKind,
    actor,
    actorRole: actorRole as PostEventRole,
    ...(detail ? { detail } : {}),
    ...(at ? { at } : {}),
  }

  if (session.mode === 'demo') {
    return NextResponse.json({ ok: true, event: addDemoAuditEvent(input), demo: true })
  }

  const orgId = session.orgId ?? (await readOrg().catch(() => null))?.orgId ?? null
  if (!orgId) {
    return NextResponse.json({ ok: false, error: 'Not signed in.' }, { status: 401 })
  }

  return NextResponse.json({
    ok: true,
    event: await appendAuditEvent(orgId, input),
    demo: false,
  })
}
