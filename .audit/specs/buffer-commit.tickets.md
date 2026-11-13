# Greenroom — tickets

One ticket per commit. Work the frontier: a ticket is ready when everything in its blocked-by is done.

## T1 — Scaffold, tokens, theme switch

- blocked by: none
- status: done
- acceptance: Next.js app builds; the ten colour tokens, two font families, type scale, radii and spacing exist as CSS variables in `app/globals.css` with four themes (stage, paper, navy, cardboard) applied via `data-theme` on `<html>`; the switcher persists to localStorage; `/` renders the shell in all four themes.

## T2 — Buffer client and OAuth

- blocked by: T1
- status: todo
- acceptance: `GET /api/auth/start` builds an authorize URL with an S256 code challenge and state, stores both in an encrypted HttpOnly cookie, and redirects to auth.buffer.com with scopes account:read posts:read posts:write notes:read notes:write offline_access. `GET /api/auth/callback` verifies state, exchanges the code at auth.buffer.com/token, stores tokens with an absolute expiry, and redirects on. Refresh happens in one place and never replays a spent token. A wrong state returns 403 with a readable reason.

## T3 — Read layer

- blocked by: T2
- status: todo
- acceptance: `lib/buffer.ts` exposes getAccount, getChannels, getConfiguration, getPosts, getScheduledPosts, getDailyLimits over one POST to api.buffer.com. Every call reads errors[0].extensions.code before data and throws a typed error. Org id and channel list are cached in the session. Rate-limit headers are parsed. No endpoint is fetched twice in one session.

## T4 — Seed data and demo switch

- blocked by: T1
- status: todo
- acceptance: `lib/seed.ts` exports a Studio North brand: 4 channels, 247 posts of real prose, a posting schedule, a queue and a pillar split. Session `mode` is demo or real and every data function branches on it. Demo makes zero network calls and is entered from the landing page without auth.

## T5 — Account type, right after connecting

- blocked by: T2, T4
- status: todo
- acceptance: The moment the account connects (or the demo starts), before any reading happens, the app asks "Who is this for?" with personal and client. The choice is stored in the session, shown in the rail afterwards, and changes the end of the loop: personal goes straight to the dashboard on approval, client produces a share link. Changing it later is possible from settings.

## T6 — Onboarding

- blocked by: T3, T4, T5
- status: todo
- acceptance: After the account-type step, four screens in order: reading (per-channel counts that sum to the total), voice (traits derived from the fetched or seeded posts plus a sample), pillars (rename, remove, add; mix bar follows), schedule (real times in the channel's timezone; paused days marked). Progress survives a refresh.

## T7 — Plan the week

- blocked by: T6
- status: todo
- acceptance: The app computes open slots for the chosen week from the schedule and the queue, shows the mix dial, and on "Draft the week" produces one draft per slot with a pillar assigned, each within its channel's limit. Generation uses DeepSeek and degrades to a labelled template when no key is present.

## T8 — Visuals: suggest, upload, attach

- blocked by: T7
- status: todo
- acceptance: For each draft the AI proposes a visual direction in one line plus alt text. The user can attach an image by uploading a file or pasting a URL. An uploaded file is stored through Vercel Blob and the app receives a public https URL; if no Blob token is configured the upload control explains that and falls back to URL entry. The attached URL is checked for public reachability at preflight and passed to Buffer in the asset array. A post with an unreachable image cannot be sent.

## T9 — Week screen and agent thread

- blocked by: T7
- status: todo
- acceptance: The week renders with cue lamps matching each post's state; the arrows move to the previous and next week and the URL carries the week; the right rail lists outstanding decisions and each chip applies its decision for real.

## T10 — Preflight

- blocked by: T8, T9
- status: todo
- acceptance: Selecting a post opens preflight with one tab per targeted channel. Each tab shows that channel's own render and its own ruler scaled to that channel's limit, plus live checks: length against configuration rules, media reachability, link-versus-media conflict, duplicate text, daily limit. A post over on any targeted channel cannot be sent until fixed or overridden, and the overflow amount is stated.

## T11 — Share link

- blocked by: T5, T10
- status: todo
- acceptance: In client mode, approving creates a tokenised public URL and shows it with a copy button. The link opens a read-only review page with no Buffer account and no auth.

## T12 — Approval gate

- blocked by: T11, T3
- status: todo
- acceptance: Client comments are written with createCollaborationNote on the content item so they appear in Buffer. Approving calls promoteContentItemDraftToPosts; on success the posts appear scheduled in Buffer. On failure the app falls back to per-channel createPost and reports which path ran. Nothing is scheduled in client mode without an approval.

## T13 — Calendar

- blocked by: T9
- status: todo
- acceptance: Month grid with every post on its day and a channel mark; clicking a day opens its detail; dragging a post to another day reschedules it via editPost and the calendar updates; arrows change month.

## T14 — States

- blocked by: T10
- status: todo
- acceptance: Empty, loading, error, at-limit and duplicate are each reachable in the demo and designed: no posts planned; skeletons during generation; expired token and failed mutation each with a next step; a channel over its daily cap marked and refused by preflight; the same text already queued flagged before creation.

## T15 — Deploy and verify

- blocked by: T14
- status: todo
- acceptance: Deployed to Vercel at a stable production domain; the registered redirect URI matches exactly; a real OAuth connect from production completes and loads the org and channels; one real post is created and visible in Buffer.
