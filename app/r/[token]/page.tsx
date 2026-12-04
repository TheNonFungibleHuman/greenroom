import { redirect } from 'next/navigation'
import ReviewClient from '@/components/ReviewClient'
import { isShareId, readOrgShare, readShare, resolveReviewSlug, saveShare, shareIdForOrg } from '@/lib/share-store'
import { readShareToken } from '@/lib/review'

export const dynamic = 'force-dynamic'

/**
 * The public review link. No Buffer account, no login — the token is the whole
 * credential, and it is signed so it cannot be edited to reach someone else's week.
 *
 * There is one link per organisation now. A week-scoped address from before that change
 * still opens: it forwards to the permanent one rather than telling the client their
 * link is broken.
 */
export default async function ReviewPage({ params }: { params: Promise<{ token: string }> }) {
  const { token: rawToken } = await params
  const token = (await resolveReviewSlug(rawToken).catch(() => null)) ?? rawToken

  const permanent = await readOrgShare(token).catch(() => null)
  if (!permanent && isShareId(token)) {
    const week = (await readShare(token).catch(() => null)) ?? readShareToken(token)
    if ((week?.orgId || week?.orgName) && !week.demo) {
      // Fold the week into the permanent link before forwarding. Demo shares stay on
      // their own 7-character link so they never write or redirect onto a shared
      // organisation record. If the fold is refused, stay on this address instead: a
      // share that opens beats a redirect to nothing.
      const permanentId = shareIdForOrg(week.orgId || week.orgName)
      const already = await readOrgShare(permanentId).catch(() => null)
      const folded = already ? true : await saveShare(week).catch(() => null)
      if (folded) redirect(`/r/${permanentId}`)
    }
  }

  return <ReviewClient token={token} />
}
