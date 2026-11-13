import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const maxDuration = 20

/**
 * The single most expensive failure in Buffer's API is a media URL that works when
 * the post is created and is dead by the time it publishes — the post then fails
 * silently, hours later.
 *
 * So preflight actually fetches the URL, the way Buffer will. A redirect is
 * followed because Buffer follows it; a page that asks for a login is a failure,
 * because Buffer cannot log in either.
 */
export async function GET(req: Request) {
  const url = new URL(req.url).searchParams.get('url')
  if (!url) return NextResponse.json({ ok: false, message: 'No URL given.' }, { status: 400 })

  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return NextResponse.json({ ok: false, message: 'That is not a valid URL.' }, { status: 400 })
  }
  if (!/^https?:$/.test(parsed.protocol)) {
    return NextResponse.json({ ok: false, message: 'The URL must start with https://' }, { status: 400 })
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 12_000)

  try {
    const res = await fetch(parsed.toString(), {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        // A real browser UA. Several CDNs reject unknown agents outright, and a
        // false "unreachable" is worse than no check at all.
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0 Safari/537.36',
        Accept: 'image/avif,image/webp,image/*,video/*,application/pdf,*/*;q=0.8',
      },
    })

    const type = res.headers.get('content-type') ?? ''
    const length = Number(res.headers.get('content-length') ?? 0)

    if (!res.ok) {
      return NextResponse.json({
        ok: false,
        status: res.status,
        message:
          res.status === 401 || res.status === 403
            ? 'That URL needs a login, so Buffer will not be able to fetch it.'
            : `That URL answered ${res.status}. Buffer will not be able to fetch it.`,
      })
    }

    const isMedia = /^(image|video|application\/pdf)/.test(type)
    if (!isMedia && /text\/html/.test(type)) {
      return NextResponse.json({
        ok: false,
        status: res.status,
        message: 'That URL returns a web page, not a file. Use a direct link to the image.',
      })
    }

    return NextResponse.json({
      ok: true,
      status: res.status,
      contentType: type,
      bytes: length || undefined,
      message: `Reachable${type ? ` · ${type.split(';')[0]}` : ''}${length ? ` · ${Math.round(length / 1024)} KB` : ''}`,
    })
  } catch (e) {
    const aborted = (e as Error).name === 'AbortError'
    return NextResponse.json({
      ok: false,
      message: aborted
        ? 'That URL did not answer in time. Buffer may also time out.'
        : 'That URL could not be reached from the server.',
    })
  } finally {
    clearTimeout(timer)
  }
}
