#!/usr/bin/env node
/**
 * Set up Cloudflare R2 for Greenroom from an API token.
 *
 * Run:  node scripts/r2-setup.mjs
 * Needs CLOUDFLARE_API_TOKEN in the environment (Account → Cloudflare R2 → Edit).
 *
 * It creates the bucket, enables the public r2.dev URL, and tries to mint the
 * S3 access key the app needs. Every step prints its own result so a permission
 * problem names itself instead of hiding behind a later failure.
 */
const TOKEN = process.env.CLOUDFLARE_API_TOKEN
const BUCKET = process.env.R2_BUCKET_NAME ?? 'greenroom'
const API = 'https://api.cloudflare.com/client/v4'

if (!TOKEN) {
  console.error('CLOUDFLARE_API_TOKEN is not set.')
  process.exit(1)
}

async function call(method, path, body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${TOKEN}`,
      'content-type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  let json = null
  try {
    json = await res.json()
  } catch {
    /* some errors are not JSON */
  }
  return { ok: res.ok && json?.success !== false, status: res.status, json }
}

function report(label, r) {
  if (r.ok) {
    console.log(`✓ ${label}`)
    return true
  }
  const errors = r.json?.errors ?? []
  console.log(`✗ ${label}  [${r.status}]`)
  for (const e of errors) console.log(`    ${e.code}: ${e.message}`)
  if (!errors.length) console.log(`    ${JSON.stringify(r.json).slice(0, 300)}`)
  return false
}

const accounts = await call('GET', '/accounts')
if (!report('list accounts', accounts)) process.exit(1)

const list = accounts.json.result ?? []
if (!list.length) {
  console.log('No accounts on this token.')
  process.exit(1)
}
const accountId = list[0].id
console.log(`  account: ${list[0].name} (${accountId})`)
if (list.length > 1) {
  console.log(`  ${list.length} accounts visible; using the first. Set R2_ACCOUNT_ID yourself if that is wrong.`)
}

const created = await call('POST', `/accounts/${accountId}/r2/buckets`, { name: BUCKET })
const alreadyThere =
  !created.ok && JSON.stringify(created.json ?? '').includes('already')
if (alreadyThere) console.log(`✓ bucket ${BUCKET} already exists`)
else report(`create bucket ${BUCKET}`, created)

const domain = await call('PUT', `/accounts/${accountId}/r2/buckets/${BUCKET}/domains/managed`, {
  enabled: true,
})
const publicBase = domain.json?.result?.domain
if (report('enable the public r2.dev URL', domain) && publicBase) {
  console.log(`  public base: https://${publicBase}`)
}

// Server-side S3 credentials. This endpoint may not be available to every token,
// which is fine: the dashboard can mint the same pair in one click.
const s3 = await call('POST', `/accounts/${accountId}/r2/api-tokens`, {
  name: `greenroom-${Date.now()}`,
  policies: [
    {
      effect: 'allow',
      resources: { [`com.cloudflare.edge.r2.bucket.${accountId}_default_${BUCKET}`]: '*' },
      actions: ['*'],
    },
  ],
})
if (s3.ok) {
  const v = s3.json.result ?? {}
  console.log('✓ minted an R2 access key')
  console.log(JSON.stringify(v, null, 2))
} else {
  console.log('✗ could not mint an R2 access key from the API')
  console.log('    Create one in the dashboard: R2 → Manage R2 API Tokens → Object Read & Write,')
  console.log(`    scoped to the ${BUCKET} bucket. You need the Access Key ID and Secret.`)
}

console.log('\n--- values the app needs ---')
console.log(`R2_ACCOUNT_ID=${accountId}`)
console.log(`R2_BUCKET=${BUCKET}`)
console.log(`R2_PUBLIC_BASE=${publicBase ? 'https://' + publicBase : '(copy it from the bucket settings)'}`)
