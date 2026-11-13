# Greenroom — spec

One page. The PRD says what and why; this says what gets built and what "done" means.

## Scope

A Next.js app on Vercel, OAuth against Buffer, DeepSeek for generation, one SQLite-free
session in an encrypted cookie. No database: state that must survive lives in Buffer itself
(content items, posts, notes) or in the session.

Two flows sharing every component:

- **Demo** — seeded brand (Studio North), no auth, no network. Repeatable for the video.
- **Real** — live OAuth, live Buffer reads and writes.

## Screens, in order

1. **Landing** — what it is, one primary action ("Connect Buffer"), and a "See it with sample data" link into the demo.
2. **Reading** — the loading state. Per-channel counts that sum to the total. Real progress while `posts` paginates; seeded instantly in demo.
3. **Voice** — traits + a generated sample. "Looks right" / "Adjust".
4. **Pillars** — four editable pillars with counts and share, mix bar, add/remove.
5. **Schedule** — the week as it is, from `postingSchedule` + `timezone`; paused days shown, not hidden.
6. **Shape the week** — mix dial, the slots it produces, "Draft the week".
7. **Week** — the home. Left rail, week list with cue lamps, right rail = **agent thread** where decisions appear. Week nav ‹ ›.
8. **Preflight** — per-channel: channel tabs, that channel's render, that channel's ruler and checks, "Send to review".
9. **Who is this week for?** — personal vs client. Personal → dashboard. Client → create link.
10. **Share** — the approval link with copy, plus what the client will see.
11. **Client review** (public, tokenised) — post, thread, comment box, approve / request changes.
12. **Calendar** — month grid, posts per day, drag to reschedule, click a day for its detail.

## How preflight works

A post belongs to a channel and a time. Preflight is **per post per channel**, because the same
week holds different posts on different networks.

- For the selected post, show a channel tab per channel it targets.
- Selecting a tab renders that network's own preview (its chrome, its truncation) and that
  network's own ruler, scaled to that network's limit.
- Checks, all real: length against `Query.configuration` rules, media reachability if any asset
  exists, link-vs-media conflict, duplicate text already queued on that channel, and
  `dailyPostingLimits.isAtLimit` for that channel.
- Nothing is scheduled until every targeted channel passes or is explicitly overridden.

## How the approval gate works

The draft is a `createContentItemDraft` — a channel-less content item. It is not a post and
cannot publish. Client comments are written as `createCollaborationNote` on the content item, so
they appear in the owner's Buffer. Approval calls `promoteContentItemDraftToPosts`, which is the
only path from draft to scheduled. If that mutation fails, fall back to per-channel `createPost`.

## Data and limits

- Cache org id + channel list for the session; never fetch per page load.
- `Query.configuration` once per session, cached; if it errors, fall back to the documented static limits.
- History read is capped (200 posts per channel) and paginated at 100.
- Every Buffer write is wrapped: check `errors` first, then the payload union, then the typed message.
- No blind retries on writes; `createPost` has no idempotency key.
- Generation: DeepSeek `deepseek-flash`, one call per screen that needs it, JSON-mode where possible.

## Acceptance

A reviewer can check each of these by using the app.

1. Landing → Connect Buffer → real OAuth consent → back in the app with the org and channels loaded.
2. Reading screen shows per-channel counts that add up, then moves on by itself.
3. Voice screen shows traits derived from the fetched posts, not from constants.
4. Pillars are editable: rename, remove, add; the mix bar reflects the change.
5. Schedule screen shows real `postingSchedule` times in the channel's timezone and marks paused days.
6. "Draft the week" produces one draft per open slot, each with a pillar, and each within its channel's limit.
7. Week screen shows the week with cue lamps matching each post's state; ‹ › moves between weeks.
8. The agent thread lists the outstanding decisions and each chip actually applies one.
9. Preflight switches channel tabs, and each tab shows that channel's own preview and its own ruler.
10. Preflight blocks a post that is over on any targeted channel and says by how much.
11. "Who is this week for?" branches: personal goes to the dashboard and creates nothing; client produces a link.
12. The client link opens with no Buffer account, shows the post, accepts a comment, and approving schedules the post in Buffer.
13. The comment written by the client appears as a note on the content item in Buffer.
14. Calendar shows the month with posts on their days, and dragging a post to another day reschedules it.
15. Empty, loading, error, at-limit and duplicate states are all reachable and designed.
16. The demo flow runs end to end with no Buffer account and no network.
17. Theme switcher changes the palette across all four skins and persists.
