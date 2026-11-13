import ReviewClient from '@/components/ReviewClient'

export const dynamic = 'force-dynamic'

/**
 * The public review link. No Buffer account, no login — the token is the whole
 * credential, and it is signed so it cannot be edited to reach someone else's week.
 */
export default async function ReviewPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  return <ReviewClient token={token} />
}
