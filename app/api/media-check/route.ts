import { NextResponse } from 'next/server'
import { lookup } from 'dns/promises'
import { isIP } from 'net'
import { getSession } from '@/lib/session'

export const runtime = 'nodejs'
export const maxDuration = 20

const MAX_REDIRECTS = 3

/** True when an IPv4 or IPv6 address belongs to loopback, private, link-local, or metadata ranges. */
export function isPrivateIp(ip: string): boolean {
  const v = isIP(ip)
  if (v === 4) {
    const parts = ip.split('.').map(Number)
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true
    const [a, b] = parts
    if (a === 0 || a === 10 || a === 127) return true
    if (a === 169 && b === 254) return true
    if (a === 172 && b >= 16 && b <= 31) return true
    if (a === 192 && b === 168) return true
    if (a === 100 && b >= 64 && b <= 127) return true // CGNAT
    if (a >= 224) return true // multicast / reserved
    return false
  }
  if (v === 6) {
    const norm = ip.toLowerCase()
    if (norm === '::1' || norm === '::') return true
    if (norm.startsWith('::ffff:')) return isPrivateIp(norm.slice(7))
    if (norm.startsWith('fc') || norm.startsWith('fd')) return true // ULA fc00::/7
    if (norm.startsWith('fe8') || norm.startsWith('fe9') || norm.startsWith('fea') || norm.startsWith('feb')) {
      return true // link-local fe80::/10
    }
    if (norm.startsWith('ff')) return true // multicast
    return false
  }
  return true
}

async function assertPublicHost(parsed: URL): Promise<string | null> {
  if (!/^https?:$/.test(parsed.protocol)) return 'The URL must start with https://'
  const host = parsed.hostname.replace(/^\[|\]$/g, '').toLowerCase()
  if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
    return 'That host is not publicly reachable.'
  }
  if (isIP(host)) {
    return isPrivateIp(host) ? 'Private or local addresses cannot be checked.' : null
  }
  try {
    const addrs = await lookup(host, { all: true })
    if (addrs.length === 0) return 'That host could not be resolved.'
    if (addrs.some((a) => isPrivateIp(a.address))) {
      return 'Private or local addresses cannot be checked.'
    }
    return null
  } catch {
    return 'That host could not be resolved.'
  }
}

export async function GET(req: Request) {
  const session = await getSession()
  if (session.mode !== 'real' && session.mode !== 'demo') {
    return NextResponse.json({ ok: false, message: 'Sign in to check media URLs.' }, { status: 401 })
  }

  const url = new URL(req.url).searchParams.get('url')
  if (!url) return NextResponse.json({ ok: false, message: 'No URL given.' }, { status: 400 })

  let current: URL
  try {
    current = new URL(url)
  } catch {
    return NextResponse.json({ ok: false, message: 'That is not a valid URL.' }, { status: 400 })
  }

  const blocked = await assertPublicHost(current)
  if (blocked) return NextResponse.json({ ok: false, message: blocked }, { status: 400 })

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 12_000)

  const headers = {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0 Safari/537.36',
    Accept: 'image/avif,image/webp,image/*,video/*,application/pdf,*/*;q=0.8',
  }

  try {
    let res: Response | null = null
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      // Prefer HEAD to avoid downloading multi-hundred-MB videos into memory; fall back to
      // a 1-byte Range GET only if the origin refuses HEAD.
      res = await fetch(current.toString(), {
        method: 'HEAD',
        redirect: 'manual',
        signal: controller.signal,
        headers,
      })
      if (res.status === 405 || res.status === 501) {
        res = await fetch(current.toString(), {
          method: 'GET',
          redirect: 'manual',
          signal: controller.signal,
          headers: { ...headers, Range: 'bytes=0-0' },
        })
        await res.body?.cancel().catch(() => undefined)
      }

      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get('location')
        if (!loc || hop === MAX_REDIRECTS) {
          return NextResponse.json({
            ok: false,
            status: res.status,
            message: 'That URL redirected too many times for Buffer to follow.',
          })
        }
        current = new URL(loc, current)
        const hopBlocked = await assertPublicHost(current)
        if (hopBlocked) return NextResponse.json({ ok: false, message: hopBlocked }, { status: 400 })
        continue
      }
      break
    }

    if (!res) return NextResponse.json({ ok: false, message: 'No response from media host.' })

    const type = res.headers.get('content-type') ?? ''
    const contentRange = res.headers.get('content-range') ?? ''
    const totalFromRange = /\/(\d+)$/.exec(contentRange)?.[1]
    const length = Number(totalFromRange ?? res.headers.get('content-length') ?? 0)

    if (!res.ok && res.status !== 206) {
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
