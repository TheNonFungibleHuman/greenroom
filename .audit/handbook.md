# Buffer Commit — Developer Handbook (primary source)

Source: https://buffer.notion.site/Buffer-Commit-Developer-Handbook-3d7a7f5a00fd80918466e36eb2cba9f8
Extracted via Notion's `loadCachedPageChunkV2` API — the page is JS-rendered, so a plain fetch
returns only the table of contents. 98 blocks walked.

> **Where this conflicts with the public docs, this wins.** It is written for this contest.

## The ask (verbatim)

> build a web app or an integration that makes creating and publishing content noticeably better,
> using the Buffer API to power at least one of its core features. Think of something Buffer users
> could pick up and use, whether that's a capability Buffer doesn't have yet or a bridge between
> Buffer and a tool people already rely on.

## Eligibility-critical facts

**App client is mandatory.**
> You need to create an app client. An app client runs OAuth and lets any Buffer user connect their
> account to your app. You can use a personal API key to prototype queries in the Explorer, but your
> submission has to be an app client to be eligible.

**Two extra app clients granted to participants**, regardless of plan. Reset to normal after the
deadline; clients created during the window are kept.

**Private (confidential) client** is the recommendation for web apps. Public client only if code
ships to the user — mobile, desktop, SPA, **anything open source**.

**Scopes:** "Only what your application needs. Most projects need `account:read` `posts:write` to
start. They're space-separated in the authorization request."

**No approval step.** Create the client, get credentials, build.

## OAuth — the failure modes, in Buffer's own words

| Symptom | Cause / fix |
|---|---|
| localhost URI rejected | Localhost must be **HTTPS**, even locally. `http://localhost:3000/callback` is rejected. Register https and use a self-signed cert. |
| `redirect_uri_mismatch` | Must match character for character in **three** places: registered, authorize request, token exchange. Watch trailing slash, port, http vs https, `127.0.0.1` vs `localhost`. |
| `Invalid state parameter` | Session not surviving between login route and callback. On serverless this is an in-memory session store — the two requests hit different instances. Use an encrypted cookie or shared store. |
| PKCE skipped | **PKCE is required for every client, including confidential ones.** |
| No refresh token | `offline_access` must be in the authorization request. |
| All users disconnected at once | A refresh token was replayed. They are single-use and rotating; reuse revokes the entire grant. Persist the new token the instant refresh succeeds; never retry a failed refresh with the same token. |

## API mechanics

- One endpoint: `https://api.buffer.com`. Always **POST**. `Authorization: Bearer`. Body is
  `{"query": …, "variables": …}`.
- `organizationId` is needed by nearly everything. Fetch once from
  `account { organizations { id name } }` and hold it.
- `saveToDraft: true` creates and validates a post without publishing — the sanctioned test path.
- **No upload endpoint.** Media must be hosted by us at a public URL.

## The metrics wall

> **No. Metrics aren't supported for third-party applications.** They're only available for personal
> workflows and require authentication with a personal API key, which is out of scope for this challenge.

Independently confirmed in the Post Metrics guide: reading metrics needs the `insightsRead` scope,
**which an App Client cannot request through OAuth**.

→ Any analytics/insights product is impossible for this contest. This is the single biggest
category filter.

## Rate limits — the real budget

> The Free Tier gets **100 requests per 15 minutes, 250 per 24 hours, and 3,000 per 30 days**.
> **Limits apply per client, not per user: everyone who connects to your app shares your quota,
> judges included.**

→ **Judges draw from the same bucket we do.** A build that polls or refetches per page load will 429
during judging. Feeling live while spending almost no requests is the core engineering problem.

Mitigations Buffer names: cache what rarely changes, filter server-side, request only rendered
fields, honour `Retry-After` rather than looping. On serverless, wait out short values and surface
long ones (functions bill wall-clock and time out).

## Build details

- Submission form asks for a team captain and every team member; all members must be registered.
- **Submissions are final once sent.** No edits. Everything must be verified *before* submitting.
- Terms: https://buffer.com/api/commit/terms

## Discrepancies to resolve by measurement, not by reading

1. **Rate numbers disagree.** Handbook: Free = 100/15m, 250/24h, 3,000/30d. Rate Limits guide: app
   client base = 100/15m, 500/24h, 15,000/30d, growing per authorized user. Assume the handbook
   (lower) until measured from real response headers.
2. **Private client vs Build-in-Public award.** Confidential client implies closed source; the docs
   say open source needs a public client. These collide. Decide deliberately.
