# Guided tour — proposal

Library: [`@hamur/react/tour`](https://hamur.dev/docs/tour) — `Tour.Root` takes `steps`, each with an
`id`, a `target` ref (or `null` for a centered step) and `data` for the copy; `Tour.Popup`,
`Tour.Spotlight`, `Tour.Backdrop`, `Tour.Progress`, `Tour.Next/Previous/Skip/Close` are its parts.
It is **not on npm yet**, so this is a plan for when it ships (or a shape to hand-roll meanwhile).

## Principles

1. **Two tours, not one.** A personal account never shares a link and never approves a client. Teaching
   it the review loop teaches a job it does not have.
2. **Tour the decision, not the furniture.** The product's whole idea is *nothing publishes until someone
   says yes*. Every tour step serves that loop; the calendar, pillars and settings get one step each.
3. **Anchor to real state.** The tour runs on an empty week, so step 2 ("Plan with AI") fills it and
   step 4 targets a row that only exists because step 2 ran. `targetTimeout` covers the delay.
4. **One pass, then out of the way.** Store completion per account type; re-open from settings.

## Personal — 7 steps

| # | Target | Copy |
|---|---|---|
| 1 | centered | "This is your week. It is empty because nothing is planned yet." |
| 2 | `Plan with AI` | "This reads your last posts and writes six drafts in your voice. Each one carries a reason." |
| 3 | plan rows | "Six drafts, each for a different day and angle. Nothing publishes from here." |
| 4 | a post row | "Open one to edit it, add an image, or check how it looks on the platform." |
| 5 | preview pane | "This is the post as it will appear — real chrome, real character limit." |
| 6 | `Approve` / schedule | "Approve the ones you like. Approved posts go into your Buffer schedule; the rest you can leave." |
| 7 | `Pillars` | "Pillars keep the week from repeating itself. Change them any time." |

Optional 8th, centered: "That's it. Your week is in the calendar, and Buffer has the schedule."

## Client — 9 steps

| # | Target | Copy |
|---|---|---|
| 1 | centered | "This is a client account. You write, they approve, Buffer publishes." |
| 2 | `Plan with AI` | same as personal, plus "in the voice of the account you manage" |
| 3 | a post row → preview | "Open one to edit it and see it as the platform will show it." |
| 4 | `Send to review` | "This puts the draft in Buffer and marks it as waiting on the client. Nothing publishes yet." |
| 5 | `Share with client` | "This mints a link. They open it in a browser — no Buffer account, no login." |
| 6 | client link (new tab) | "They see the same posts. They can approve, or leave a note." |
| 7 | bell | "Their notes land here. Wire a Slack or Telegram webhook in Account and they reach your phone." |
| 8 | `Approved` badge | "When they approve, it is scheduled on your real Buffer account automatically." |
| 9 | `Calendar` | "Everything scheduled and sent is here. Pillars live next to it." |

Steps 5–8 are skipped entirely for personal accounts; step 7 is skipped for personal too (the bell still
works, there is just nothing to configure).

## Where it opens from

- First visit after setup: open automatically, once per account type.
- Afterwards: a "Take the tour" item in `Account`, plus a small `?` in the week header.
- `localStorage`: `gr-tour-v1-personal` / `gr-tour-v1-client`, cleared by "Restart tour".

## What I would not do

Do not tour settings, uploads, themes or the theme switcher. They are recoverable by poking around, and
every step spent there is a step not spent on the one loop that makes the product do something.

---

# Personal spine — recommendation

The personal account should be one line: **plan → edit → schedule**, with the AI carrying the writing.

What already works: planning, per-slot subjects, preview, schedule editing, promoting to Buffer on
approval, the calendar.

What should change, in priority order:

1. **Hide the client furniture.** `Share with client`, the bell's empty hint and any "waiting on client"
   language should not appear when `accountType === 'personal'`. Verify the share button is actually
   hidden — worth checking, it may be unconditional.
2. **Say "Schedule", not "Approve".** Same mutation, different word. Approval is the client's job;
   the personal owner is scheduling their own work.
3. **One-click week accept.** Right now each post is opened and sent individually. Personal users want
   "Schedule the week" once they have skimmed it, with per-post opt-out.
4. **No review gate.** The promotion already happens on send for personal. Make that the visible
   contract: "this goes straight to your Buffer schedule".
