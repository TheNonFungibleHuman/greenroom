import { redirect } from 'next/navigation'
import ReviewClient from '@/components/ReviewClient'
import { loadReviewPayload } from '@/lib/review-loader'

export const dynamic = 'force-dynamic'

/**
 * The public review link. No Buffer account, no login — the token is the whole
 * credential, and it is signed so it cannot be edited to reach someone else's week.
 *
 * Loads the review payload on the server in parallel and passes it directly into
 * `ReviewClient` so the first paint renders posts, approvals, and notes immediately
 * without a second client-side `/api/review/[token]` round-trip.
 */
export default async function ReviewPage({ params }: { params: Promise<{ token: string }> }) {
  const { token: rawToken } = await params
  const loaded = await loadReviewPayload(rawToken).catch(() => null)

  if (loaded?.kind === 'redirect') {
    redirect(`/r/${loaded.permanentId}`)
  }

  if (loaded?.kind === 'ok') {
    return <ReviewClient token={loaded.token} initialData={loaded.data} />
  }

  return <ReviewClient token={rawToken} />
}
