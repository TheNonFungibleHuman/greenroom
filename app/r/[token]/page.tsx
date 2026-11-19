import { redirect } from 'next/navigation'
import ReviewClient from '@/components/ReviewClient'
import { isShareId, readOrgShare, readShare, shareIdForOrg } from '@/lib/share-store'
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
  const { token } = await params

  const permanent = await readOrgShare(token).catch(() => null)
  if (!permanent && isShareId(token)) {
    const week = (await readShare(token).catch(() => null)) ?? readShareToken(token)
    if (week?.orgName) redirect(`/r/${shareIdForOrg(week.orgName)}`)
  }

  return <ReviewClient token={token} />
}
