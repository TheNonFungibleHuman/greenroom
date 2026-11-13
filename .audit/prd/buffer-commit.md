# Greenroom — PRD

A standalone product for people who publish social content for a living. It learns how you write,
plans a week into the slots you actually have, drafts every post to fit its channel, and puts the
week behind a review gate — yours, or your client's — before anything reaches Buffer.

The room before the stage. Nothing goes on until someone opens the door.

---

## Outcome

**Greenroom turns an empty week into an approved one, and the approved week lands in Buffer.**

A social media manager connects Buffer once. Greenroom reads their history, learns their voice and
their content pillars, reads each channel's real posting schedule, and then plans the week that isn't
scheduled yet. Every draft is written for its specific channel and validated against that channel's
actual rules. The manager approves, or sends a link to their client who approves instead. Approved
content becomes real posts in Buffer, scheduled at real times.

### Who it is for

Two users, one loop:

- **The solo creator** — has a Buffer account, posts inconsistently, opens Buffer, stares at an empty
  queue, and doesn't know what to write. Greenroom answers "what do I post this week" and does the
  typing.
- **The agency / freelancer** — runs several client brands and cannot publish without sign-off.
  Greenroom is where the sign-off happens, and it happens without the client needing a Buffer account.

### The loop

1. **Connect.** Buffer OAuth. We read organizations, channels, and past posts.
2. **Learn.** AI classifies history into content pillars. The user confirms, renames, adds, removes.
3. **Read the schedule.** From each channel's real `postingSchedule` and `timezone`, plus what's
   already queued, we compute the empty slots for the coming week.
4. **Choose the shape of the week.** The user sees their own historical mix beside a recommended mix,
   and dials it. The target is an editorial opinion, not measured data (see Non-goals).
5. **Draft.** One post per open slot, channel-native, in the user's voice, guided by the chosen mix
   and pillars.
6. **Preflight.** Every draft is checked against its channel's real rules and shown in a true preview
   with a fit ruler. Nothing ships that would be rejected.
7. **Gate.** Personal path: the user approves. Client path: a share link, the client reads and comments,
   their feedback is written into the content item's Buffer Note thread, and approval promotes the
   draft to scheduled posts.
8. **Land.** Approved drafts are created in Buffer as real posts at real times.

### Two flows, deliberately

- **Demo flow** — fully seeded. A sample brand with realistic history, channels, schedule and queue.
  No auth, no API calls, clearly labelled as a demo. This is what the submission video shows, so the
  story is not hostage to one account's sparse history.
- **Real flow** — the same screens, driven by a live OAuth connection and live Buffer data. This is
  what a judge uses with their own account, and what proves the build works end to end.

Both flows share the same components. Only the data source differs.

### What success looks like

- A judge connects their own Buffer account and completes the loop without help.
- Drafts created by Greenroom appear in Buffer, scheduled, at plausible times.
- Client feedback left on a share link appears as a Note on the content item inside Buffer.
- Approving on the share link results in scheduled posts, with no further action from the owner.
- The whole story is legible in under two minutes of video.

---

## Non-goals

Each of these is excluded because of a hard API constraint, not a preference.

- **No metrics, analytics, or performance data.** `insightsRead` cannot be requested by an App Client,
  so `aggregatedPostMetrics` and `Post.metrics` are unreachable. Greenroom will never claim to know
  what performs. It knows what you *wrote*, not how it did.
- **No competitor or foreign-account analysis.** The API has no concept of an account you do not own.
  All 24 queries are scoped to the authenticated user's own organizations.
- **No social listening.** No listening surface exists; Buffer's Community API is unshipped.
- **No new channel support.** Cannot be added from outside Buffer.
- **No media upload.** There is no upload endpoint. If we attach media, it is a public stable URL the
  user supplies. Media is not required for the core loop.
- **No webhooks or push.** Buffer has none, so any sync is polling with a checkpoint. We poll as
  little as possible and never on every page load.
- **Not a Buffer composer replacement.** Greenroom plans and gates; Buffer publishes. Everything we
  produce ends in Buffer's queue.
- **No invented benchmark data.** We do not have industry performance numbers and will not present
  any. "Recommended mix" is labelled as a starting editorial opinion, never as measured fact. Same
  for any niche guidance.
- **No multi-user team management inside Greenroom.** The client reviewer is a link, not an account.

---

## Success is noticed

Observable, checkable, not vibes:

1. **OAuth completes** against a real Buffer account and the app survives a token refresh without
   logging the user out.
2. **History reads** — the app fetches past posts across every channel and paginates correctly.
3. **Pillars are editable** — the user can add, rename, and remove a pillar and the week re-plans.
4. **Slots are real** — the empty slots shown match the channel's `postingSchedule` in the channel's
   own timezone, with already-queued posts excluded and `isQueuePaused` respected.
5. **Drafts are channel-native** — each draft is within its channel's real limit as reported by
   `Query.configuration`, and the preflight ruler agrees with the API.
6. **Drafts land in Buffer** — created via the content item draft → promote path, visible in Buffer's
   own UI, at the times the plan said.
7. **Client feedback is real** — a note written on the share link appears in Buffer's Note thread on
   that content item, with the client's name in the text.
8. **Approval schedules** — approving promotes the draft and the posts appear scheduled in Buffer with
   no further action.
9. **Rate limits are respected** — the app never 429s during normal use, caches what rarely changes,
   and reads `RateLimit` headers rather than guessing.
10. **The demo flow runs with no Buffer account at all** and tells the same story.

---

## API surfaces used

| Purpose | Surface |
|---|---|
| Org + channels | `account { organizations }`, `channels` |
| Slots | `Channel.postingSchedule`, `Channel.timezone`, `Channel.isQueuePaused`, `dailyPostingLimits` |
| Voice + pillars | `posts` (paginated, own history), `tagIds` on posts |
| Real per-channel rules | `Query.configuration` → `ContentConfiguration.rules` |
| Drafts | `createContentItemDraft`, `updateContentItemDraft`, `contentItems`, `contentItem` |
| Review thread | `createCollaborationNote`, `collaborationNotes`, `selectableTeamMembers` |
| Landing in Buffer | `promoteContentItemDraftToPosts` |
| Single-channel posts | `createPost` (fallback path) |

Experimental surfaces in use: Content Items, Notes, `configuration`. Buffer's Q&A explicitly welcomes
these. Risk is accepted and mitigated: every multi-channel write falls back to per-channel
`createPost` if the content item path errors.

---

## Constraints that shape the build

- **Rate limits are one shared bucket per client**, and judges draw from it. Budget: assume 100
  requests / 15 min until measured. Cache the org ID and channel list; never fetch per page load.
- **Every non-429 error consumes quota.** A retry loop on a bad assumption is pure waste.
- **`createPost` has no idempotency key.** Never blind-retry a write; verify first.
- **Serverless sessions.** Tokens live in an encrypted HttpOnly cookie. Refresh happens in exactly
  one place, because refresh tokens are single-use and replaying one revokes the whole grant.
- **Localhost must be HTTPS**, including in dev.

---

## Open decisions

- Demo flow: fully seeded and simulated end-to-end (chosen, for a repeatable video), with the real
  flow available beside it. If a judge only ever sees the demo, they still see the product.
- Media: out of scope for the core loop. If time allows, accept a public URL and validate reachability
  at preflight.
