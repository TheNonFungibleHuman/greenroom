# Week workspace

The screen the product is built around. It answers "is this week right?" with a column per
day, open slots, a guided tour on first run, and the two actions that matter: plan with
AI or write a post yourself. In client mode it also holds the gate that produces the
review link.

## Sub-features

- **Week grid** (`/week`): seven day columns, open slots, paused days, and the week header
  with the account chip and the `Plan with AI` / `Write one` actions.
- **First-run tour**: a modal tour that dims the screen and explains one control per
  step. Client accounts get nine steps (`A client account` first); personal accounts get
  eight (`Your week`). `Skip` closes it and writes the account-type key.
  - Keys: `gr-tour-v1-client`, `gr-tour-v1-personal`.
  - Controls: `Skip`, `Back`, `Next` / `Done`, and `Close the tour` (`aria-label`).
- **Plan with AI** (`data-tour="plan"`): opens the agent thread and asks `/api/plan` for a
  draft in each open slot. This is a real write.
- **Write one** (`data-tour="write-header"`): opens an empty composer for a chosen day.
- **Open a row** (`data-tour="row"`): opens the post editor with the live platform
  preview, checks and send action.
- **Share with client** (`data-tour="share"`): mints the one-per-organisation review link
  via `/api/share`. This is a real write; the verifier only asserts the button exists.
- **Sections below the week**: `In review` (Buffer drafts waiting on the client) and
  `Cleared` (approved and scheduled).
- **Notification bell** (`data-tour="bell"`): unread client notes; opens the post the note
  belongs to.
- **Rail**: `Week`, `Calendar`, `Pillars`, `Account`, the theme switcher, and the
  identity chip (`Dana Whitfield` / `Client work` in the demo client). On `/week` with
  the inspector open the rail collapses to an icon dock; `/calendar` and `/profile`
  render the labelled rail, which is where the chip is visible at 1440x900.

## How to get to it (user POV)

1. Enter the demo and choose `A client` (see [landing-and-demo.md](landing-and-demo.md)).
   You land on `/reading`.
2. Open `Week` in the workspace rail (or navigate to `/week` directly; the verifier does
   this because `/reading` next goes to `/voice`).
3. The tour opens by itself on the first visit for that account type. Close it with
   `Skip` or click through with `Next`.
4. Change the skin with the four swatches at the bottom of the rail; the group is labelled
   `Colour theme` and each button is `<Stage|Paper|Navy|Cardboard> theme`.

## Driving it with agent-browser

```powershell
agent-browser --session gr-verify open http://localhost:3100/week
agent-browser --session gr-verify eval "document.body.innerText.includes('STEP 1 OF')"
agent-browser --session gr-verify find role button click --name "Skip"
agent-browser --session gr-verify eval "!!document.querySelector('[role=\"dialog\"]')"   # false
agent-browser --session gr-verify eval "localStorage.getItem('gr-tour-v1-client')"        # "1"

# Theme: the app reads localStorage on every load.
agent-browser --session gr-verify eval "localStorage.setItem('gr-theme','paper'); 'ok'"
agent-browser --session gr-verify reload
agent-browser --session gr-verify eval "document.documentElement.getAttribute('data-theme')"  # "paper"

# Stable tour targets, no coordinates:
agent-browser --session gr-verify find first '[data-tour="plan"]' text
agent-browser --session gr-verify find first '[data-tour="share"]' text
agent-browser --session gr-verify snapshot -i
```

What the script asserts:

- `STEP 1 OF` is on screen after the first `/week` load (the exact step count is not
  asserted; it differs by account type and entry path).
- After `Skip`, no `[role="dialog"]` remains and `gr-tour-v1-client` is `"1"`.
- `Share with client` is visible and the week header still says `Meridian Travel`. This is
  the D2 canary: if the demo door replaced the session instead of merging, the header
  flips to `Maya Chen` and the probe fails.
- The paper probe applies `data-theme="paper"` and captures `07-week-paper.png`.
- Zero console errors, zero page errors, no failed requests on every week probe.

The script does **not** click `Plan with AI` or `Share with client`. Both write (drafts,
a share record) and neither is needed to prove the screen renders. Click them only when
the question is whether the write works, and expect side effects in the demo's in-memory
store and in Buffer when the session is real.

## Gotchas

- **The tour is per account type, not per browser.** `Skip` is persisted in
  `localStorage`, so a second run in the same browser profile will not show it. The script
  starts a fresh profile; a manual session needs `localStorage.removeItem('gr-tour-v1-client')`
  or a fresh `--session` name.
- **Step count drift is expected.** The body and order live in `lib/tour.ts`; the client
  tour currently has nine steps and the personal tour eight. Assert the `STEP 1 OF` prefix
  and the first title, not the number.
- **The counter is uppercase in the DOM.** The step label uses `textTransform: uppercase`,
  and `document.body.innerText` returns the rendered casing (`STEP 1 OF 9`). A check for
  `Step 1 of` fails against a perfectly correct tour; the verifier asserts `STEP 1 OF`.
- **The tour blocks clicks on purpose.** While it is open the only interactive elements
  are its own buttons; `Skip` or `Done` must be clicked before anything else. That is why
  the verifier dismisses it before the persona and theme probes.
- **Theme fallback differs by route.** `/` defaults to `paper`; the workspace routes
  default to `stage`. A screenshot without an explicit `gr-theme` value is not comparable
  across routes.
- **`/week` needs a brand.** `weekReady && brand` gates the tour and most of the page. In
  a real account with no Buffer data it can render a different state; the script enters
  the demo first so the fixture is deterministic.
- **The dev indicator overlaps the rail.** In `next dev` the Next.js indicator sits over
  the bottom-left persona chip. Shoot proof screenshots against `next start` (prod mode).
- **`Share with client` has a precondition.** Its tooltip says a post must first be a
  Buffer draft; an empty week is not an error, the button simply has nothing to carry.
