import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { clearSession, getSession } from '@/lib/session'
import { forgetAccount } from '@/lib/accounts'
import { clearOrgSlug, deleteStored, shareIdFor, shareIdForOrg } from '@/lib/share-store'
import { deleteOrgTokens } from '@/lib/token-store'
import { readOrg } from '@/lib/data'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** Weeks 0..12 is every week the app will let you look at plus a fortnight of slack. */
const OFFSETS = Array.from({ length: 13 }, (_, i) => i)

/**
 * Delete the account: the one action that makes this Buffer organisation new again.
 *
 * It ends the session, removes the "has connected before" record, and clears what
 * Greenroom stored for this organisation — the plan, the brand read, the notes inbox, the
 * notification settings and the review links.
 *
 * Stopping at the account record was not enough: a re-signup with the same organisation
 * inherited the previous week's drafts and the previous "already sent" list, so a brand
 * new account opened on "6 planned · 1 cleared" with nothing to explain the cleared post.
 *
 * This still does not touch anything in the person's Buffer account. Drafts and posts
 * they made stay theirs.
 */
export async function POST(req: Request) {
  const url = new URL(req.url)

  try {
    const session = await getSession()
    let orgId = session.orgId
    let orgName = session.orgName ?? ''

    if (!orgId) {
      const org = await readOrg().catch(() => null)
      if (org) {
        orgId = org.orgId
        orgName = org.orgName
      }
    }

    if (orgId) {
      await forgetAccount(orgId)
      await deleteOrgTokens(orgId).catch(() => false)
      await clearOrgSlug(orgId).catch(() => false)
      const enc = encodeURIComponent(orgId)
      const orgShareId = shareIdForOrg(orgId)
      const legacyShareId = orgName && orgName !== orgId ? shareIdForOrg(orgName) : null
      const keys = [
        `notifications/${enc}.json`,
        `settings/${enc}.json`,
        `brands/${enc}-personal.json`,
        `brands/${enc}-client.json`,
        `audit/${enc}.json`,
        `audit/share-${orgShareId}.json`,
        `shares/org-${orgShareId}.json`,
        ...(legacyShareId
          ? [`audit/share-${legacyShareId}.json`, `shares/org-${legacyShareId}.json`]
          : []),
        ...OFFSETS.map((n) => `weeks/${enc}/${n}.json`),
        ...OFFSETS.map((n) => `shares/${shareIdFor(orgId, n)}.json`),
        ...(orgName && orgName !== orgId
          ? OFFSETS.map((n) => `shares/${shareIdFor(orgName, n)}.json`)
          : []),
      ]
      // Best effort and in parallel: a store that refuses one key must not stop the rest,
      // and the session still has to end.
      await Promise.all(keys.map((k) => deleteStored(k).catch(() => false)))
    }
  } catch {
    /* no session, or the store is unreachable: the cookie still gets cleared */
  }

  // Deleting makes the account new again, so the browser's memory of who it was has to
  // go too — otherwise the next sign-in would restore the old type from a cookie and
  // never ask the question this screen exists to ask.
  try {
    const jar = await cookies()
    jar.set('gr-last-account', '', { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 0 })
  } catch {
    /* the session clear below still ends this account */
  }

  await clearSession()
  return NextResponse.json({ ok: true, redirect: new URL('/', url.origin).toString() })
}
