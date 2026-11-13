import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const maxDuration = 30

const MAX_BYTES = 8 * 1024 * 1024
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

/**
 * Buffer has no upload endpoint — it fetches media from a public URL when the post
 * publishes. So "upload" means: we store the file somewhere publicly reachable and
 * hand Buffer that URL.
 *
 * Vercel Blob is the storage. It is addressed over its REST API rather than the
 * SDK so this route stays dependency-free. If no store is attached, the route says
 * so plainly and the UI falls back to pasting a URL.
 */
export async function POST(req: Request) {
  const token = process.env.BLOB_READ_WRITE_TOKEN
  if (!token) {
    return NextResponse.json(
      {
        error: 'no_storage',
        message:
          'Image upload is not configured yet. Add a Vercel Blob store to this project, or paste an image URL instead.',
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
      { error: 'too_large', message: 'That image is over 8 MB. Use a smaller one.' },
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

  const res = await fetch(`https://blob.vercel-storage.com/${path}`, {
    method: 'PUT',
    headers: {
      authorization: `Bearer ${token}`,
      'x-content-type': file.type,
      'x-api-version': '7',
      // A random suffix means two files with the same name never collide.
      'x-add-random-suffix': '1',
    },
    body: await file.arrayBuffer(),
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
