import { NextResponse } from 'next/server'
import { r2MediaEnabled, r2PublicUrl, r2PutPublic } from '@/lib/r2'
import { getSession } from '@/lib/session'

export const runtime = 'nodejs'
export const maxDuration = 30

const MAX_BYTES = 40 * 1024 * 1024
const ALLOWED = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/quicktime',
  'video/webm',
]

/**
 * Buffer has no upload endpoint. It fetches media from a public URL when the post
 * publishes, so "upload" means: store the file where anyone can read it and hand
 * Buffer that URL.
 *
 * Cloudflare R2 is preferred, because the same bucket also holds the shared weeks and
 * notes: one provider, and images get a permanent public URL with no egress bill. The
 * Vercel Blob path stays as a fallback for a project that has not moved yet. When
 * neither is configured the route says so plainly and the UI falls back to pasting a
 * URL, which always works.
 */
export async function POST(req: Request) {
  const session = await getSession()
  if (session.mode !== 'real' && session.mode !== 'demo') {
    return NextResponse.json(
      { error: 'unauthorized', message: 'Sign in before uploading media.' },
      { status: 401 },
    )
  }

  const blobToken = process.env.BLOB_READ_WRITE_TOKEN

  if (!r2MediaEnabled() && !blobToken) {
    return NextResponse.json(
      {
        error: 'no_storage',
        message:
          'Image upload is not configured. Add Cloudflare R2 (or a Vercel Blob store), or paste an image URL instead.',
      },
      { status: 501 },
    )
  }

  const form = await req.formData().catch(() => null)
  const file = form?.get('file')
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'no_file', message: 'No file was sent.' }, { status: 400 })
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      {
        error: 'too_large',
        message: `That file is over ${Math.round(MAX_BYTES / (1024 * 1024))} MB. Use a smaller one.`,
      },
      { status: 400 },
    )
  }
  if (!ALLOWED.includes(file.type)) {
    return NextResponse.json(
      { error: 'bad_type', message: 'Use a JPG, PNG, WebP or GIF.' },
      { status: 400 },
    )
  }

  const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, '-').slice(-60)
  const path = `greenroom/${Date.now()}-${safe}`
  const bytes = Buffer.from(await file.arrayBuffer())

  if (r2MediaEnabled()) {
    const ok = await r2PutPublic(path, bytes, file.type)
    const url = r2PublicUrl(path)
    if (!ok || !url) {
      return NextResponse.json(
        { error: 'store_failed', message: 'The image could not be stored. Try again, or paste a URL.' },
        { status: 502 },
      )
    }
    return NextResponse.json({ url })
  }

  const res = await fetch(`https://blob.vercel-storage.com/${path}`, {
    method: 'PUT',
    headers: {
      authorization: `Bearer ${blobToken}`,
      'x-content-type': file.type,
      'x-api-version': '7',
      // A random suffix means two files with the same name never collide.
      'x-add-random-suffix': '1',
    },
    body: bytes,
  })

  if (!res.ok) {
    return NextResponse.json(
      { error: 'store_failed', message: 'The image could not be stored. Try again, or paste a URL.' },
      { status: 502 },
    )
  }

  const json = (await res.json()) as { url?: string }
  if (!json.url) {
    return NextResponse.json({ error: 'no_url', message: 'Storage returned no URL.' }, { status: 502 })
  }

  return NextResponse.json({ url: json.url })
}
