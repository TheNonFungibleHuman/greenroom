/**
 * Renew the session, then go where the caller was heading.
 *
 * The refresh is a POST because it rotates a single-use token — see the route. If it
 * fails the grant is gone, so the only honest destination is the consent screen.
 */
export async function refreshThen(next: string): Promise<void> {
  let ok = false
  try {
    ok = (await fetch('/api/auth/refresh', { method: 'POST' })).ok
  } catch {
    /* a dropped request is the same as a failed refresh here */
  }
  window.location.href = ok ? next : '/api/auth/start'
}
