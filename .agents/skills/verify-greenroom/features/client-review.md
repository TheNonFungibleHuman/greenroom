# Client review link

The page a client opens with no Greenroom account and no login. The token is the whole
credential. It shows the shared posts as a list by default (with a Calendar toggle),
opens each post full size, takes notes, and approves post by post. Approval is what
releases the Buffer draft into the schedule.

## Sub-features

- **Review page** (`/r/[token]`): server component that resolves the token and renders
  `ReviewClient`. No session is required. The default view is the `Shared schedule` list;
  `List` / `Calendar` switch the presentation without changing the payload.
- **Review payload** (`GET /api/review/[token]`): the share, its posts, notes and approved
  ids. A short store id is read live; a legacy signed token is still accepted.
- **Light poll** (`GET /api/review/[token]?light=1`): version stamp plus approved ids, no
  Buffer call, polled while the page is open so a new post or an approval appears without
  a refresh.
- **Notes** (`POST /api/review/[token]`): a note is stored in Greenroom and written to the
  Buffer thread; it notifies the owner.
- **Approve** (`POST /api/review/[token]` with an approve action): promotes the content
  item, marks the post approved, and the button becomes `Approved`.
- **Client tour**: `Their calendar`, `Shared posts`, `Live channel preview`,
  `Client notes`, `Approve post`, `That's it`. It is keyed `gr-tour-v1-link`,
  restartable from the `Take the tour` button, and its step count is not part of the
  proof. Stable targets: `[data-tour="review-list"]`, `[data-tour="review-preview"]`,
  `[data-tour="review-notes"]`, `[data-tour="review-approve"]`.
- **Demo link** (`/r/demo`): `DEMO_SHARE_ID = 'demo'` in `lib/demo-share.ts`. The payload
  is built from `seedFor('client')` at request time; notes and approvals live in memory
  for the life of the server process.

## How to get to it (user POV)

The owner mints it from `/week` with `Share with client`; the client receives the URL and
opens it in any browser. For the seeded demo, the address is simply `/r/demo`; the landing
copy sells the link but does not put it in the nav.

1. Open `http://localhost:3100/r/demo`.
2. If the demo share is served, `Shared schedule` appears with the post list, the status
   labels and `N of 6 approved`; open a post to read it, leave a note, and use
   `Approve` when the post is still in the future. A past post shows `Window passed`.
3. If the link does not open, the page shows `This link did not open` /
   `This review link is not valid.` That is the failure state the probe must see only
   when the API is broken; the current handler serves the demo share, so a normal run
   shows `Shared schedule` and the month.

## Driving it with agent-browser

The page is client-rendered, so the useful assertions are the API status and the visible
state, not the HTML source.

```powershell
# Status first: one second, no browser.
curl.exe -s -o NUL -w '%{http_code}' http://localhost:3100/api/review/demo
curl.exe -s -o NUL -w '%{http_code}' "http://localhost:3100/api/review/demo?light=1"
curl.exe -s -o NUL -w '%{http_code}' http://localhost:3100/api/review/not-a-real-token

agent-browser --session gr-verify open http://localhost:3100/r/demo
agent-browser --session gr-verify snapshot -i
agent-browser --session gr-verify eval "document.body.innerText.includes('This link did not open')"
agent-browser --session gr-verify eval "document.body.innerText.includes('Shared schedule')"
```

Expected:

- `GET /api/review/not-a-real-token` is always `404`.
- `GET /api/review/demo` is `200` and the page renders `Shared schedule` with the six
  demo posts. `GET /api/review/demo?light=1` is also `200`.
- `POST /api/review/demo` works too. The old D1 asymmetry (writes worked, reads did not)
  is gone.
- If the page ever shows `This link did not open` while the API answers `200`, the two
  layers disagree; treat it as a defect in `ReviewClient`, not in the link.

The script curls the three statuses, picks the expected text (`Shared schedule`), probes
`/r/demo` with `-RequireAnyText`, and writes `review.apiStatus`, `review.lightStatus`,
`review.invalidTokenStatus`, `review.pageStatus` and `review.uiState` into the report.
A non-200 from `/api/review/demo` is a failure, and `?light=1` must be `200` whenever the
full payload is. The `/api/review/demo*` requests are allowlisted from the generic
failed-request counter so the explicit status assertion is the one that names the
problem.

To exercise a note or an approval (a real write, in memory for the demo):

```powershell
curl.exe -s -X POST -H "Content-Type: application/json" `
  --data '{"action":"comment","postId":"demo-post-1","text":"Looks good to me.","clientName":"Client"}' `
  http://localhost:3100/api/review/demo
```

Do not run that to prove the page renders; it changes the demo's visible state for the
rest of the server process. The review tour is restarted by the link header, not by a
fresh URL.

## Gotchas

- **D1 history (fixed).** The demo review link used to answer `404`: `GET` resolved the
  store share first, `readOrgShare('demo')` was `null`, `isShareId('demo')` was `false`
  (the regex is `^[A-Za-z0-9_-]{7,24}$` and `demo` is four characters),
  `readShareToken('demo')` was `null`, and the handler returned `404` before it reached
  its `token === DEMO_SHARE_ID` branch. The fix moves the demo short-circuit to the top
  of `GET`, exactly as `POST` already had it; `?light=1` lives inside that branch. The
  probe now asserts `200`; a `404` means the branch moved back behind the store lookup.
- **Demo notes die with the process.** `lib/demo-share.ts` keeps notes and approvals in
  module-level maps. Restarting `next start` empties them; a probe that writes a note and
  then restarts is not proving persistence.
- **Approval can be disabled by time.** The approve button is disabled for a post whose
  `dueAt` has passed and that is not already approved. The demo places its six posts in
  the current week, so most are in the future; do not assume every button is enabled.
- **`?light=1` is a poll, not a page.** It returns `{ts, approved, demo}` only. A `404`
  here while the full payload is `200` means the demo branch moved again; the script
  fails on that mismatch.
- **The approved set is remembered in the browser too.** `ReviewClient` keeps
  `gr-approved-[token]` in `localStorage`, so a reload can show an approval the server
  forgot (in-memory demo, restart). Use a fresh browser profile when the server state
  matters.
- **The route is public.** There is no session check on `/r/[token]`; the token is the
  credential. Do not add auth in front of it without changing the product promise.
