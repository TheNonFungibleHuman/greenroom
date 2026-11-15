# Guided tour — proposal

Library: [`@hamur/react/tour`](https://hamur.dev/docs/tour). `Tour.Root` takes `steps` (each an `id`, a
`target` ref or `null` for a centered step, and `data` for copy); `Tour.Popup`, `Tour.Spotlight`,
`Tour.Backdrop`, `Tour.Progress`, `Tour.Next/Previous/Skip/Close` are its parts. **Not on npm yet** — plan
for when it ships, or hand-roll the same shape.

## It narrates; it does not ask them to do anything

The tour is a **passive walkthrough**. The person watches, reads, and moves on. Nothing is clickable and
nothing is required of them:

- `modal` (default `true`) — everything outside the popup is inert and hidden from screen readers.
- **`disableTargetInteraction: true`** — this is the one that matters. By default the hole in the
  spotlight lets the pointer through to the target; with this set, the tour cannot be "played" by
  clicking the thing it is describing.
- `disablePointerDismissal: true` — a stray click outside does not dismiss it.
- Advance only with **Next / Previous**; **Skip** is always visible and ends it for good.
- `Escape` closes, as it should for any dialog.

Copy is therefore in the third person and about consequences — *"this reads your last posts and writes
six drafts"*, *"approved posts go to your Buffer schedule"* — never *"click here to plan"*.

## Anchoring without requiring a click

The tour runs on whatever is on screen, and steps are ordered so the ones that need content come last.
`missingTarget: 'skip'` means an empty week simply skips the row-and-preview steps instead of pointing
at nothing. `targetTimeout: 4000` covers the plan arriving.

## Personal — 7 steps

| # | Anchor | Says |
|---|---|---|
| 1 | centered | "This is your week. It is empty because nothing is planned yet." |
| 2 | Plan with AI | "This reads your last posts and writes drafts in your voice, one per open slot." |
| 3 | the week rows | "Each draft gets a different angle, so the week does not repeat itself." |
| 4 | a post row | "Opening one shows the post as the platform will show it, with its character limit." |
| 5 | preview pane | "This is exactly what goes out. You can change the words or add an image here." |
| 6 | send button | "Scheduling puts it in your Buffer queue. Nothing goes out until you do this." |
| 7 | centered | "The calendar shows what is coming. Pillars keep the subjects from repeating. That is the whole loop." |

## Client — 9 steps

| # | Anchor | Says |
|---|---|---|
| 1 | centered | "This is a client account: you write, they approve, Buffer publishes." |
| 2 | Plan with AI | "Same planning, but in the voice of the account you manage." |
| 3 | a post row | "Open one to check the wording and see it as it will appear." |
| 4 | Send to review | "This puts the draft in Buffer and marks it as waiting. It cannot publish yet." |
| 5 | Share with client | "This makes a link. Your client opens it in a browser — no Buffer account, no sign-in." |
| 6 | centered | "They see the same posts, and can approve them or leave a note on any one." |
| 7 | the bell | "Their notes arrive here and count until you read them. Account → Notifications sends them to Slack or Telegram as well." |
| 8 | Approved badge | "When they approve, it is scheduled on your Buffer account for you." |
| 9 | centered | "Calendar and Pillars work the same as anywhere. That is the loop: plan, review, approved, published." |

## Where it opens from

- Once per account type, after the first week is set up (not before — there is nothing to point at).
- `Account → Take the tour` to replay; `?` in the week header as the second entry point.
- `localStorage`: `gr-tour-v1-personal` / `gr-tour-v1-client`, cleared by replay.

## What not to tour

Settings, uploads, themes, the agent's chat. Every step spent there is a step not spent on the one loop
that makes the product do something.

---

# Personal spine — what changed

The rule you gave: **personal runs the same interactions as client, minus the client spine** (review,
sharing, notifications).

Kept identical: planning, per-slot subjects, the composer, preflight and live preview, image handling,
adaptation, schedule editing, the calendar, pillars, the themed UI.

Removed for `accountType === 'personal'`:

| Surface | Before | Now |
|---|---|---|
| `Share with client` | already hidden | unchanged |
| Bell in the nav | shown to everyone | **hidden** — `sessionIsClient()` gates the route, the bell renders nothing |
| Account → Notifications | shown to everyone | **hidden** — same gate |
| Preflight send button | "Send to review" | **"Schedule it"** |
| Agent line after planning | "…or send it to review" | "…or schedule it" |

The reason the gate lives server-side rather than in the component: a personal account should not be
able to receive a note at all, and hiding a button while leaving the endpoint open is how a "hidden"
feature comes back. `GET /api/notifications` now answers `{ client: false }` and the store is never
consulted.

Still worth doing (not built):
1. **One "Schedule the week"** — personal users skim and accept; today it is post by post.
2. **Say what happens next** on the personal send: "goes straight to your Buffer schedule", not
   "waiting on your client".
