# Calendar and account

Two supporting screens that share the workspace rail. Calendar answers "does the month
have holes, and what is already committed?". Account is the single place for the managed
account, the posting schedule, the owner's name, and the personal profile.

## Sub-features

- **Calendar** (`/calendar`): a real month grid, not a list. Header is the month and year
  plus the post count (`December 2026` / `1 post`); `Previous month` and `Next month`
  arrows; weekday headings; out-of-month days dimmed; today ringed; a post chip on each
  day with a post. The right panel shows the selected day's posts, a legend
  (`Scheduled published in Buffer` / `Planned draft in Greenroom`) and `Open Week planner`.
- **Post count**: the grid merges `brand.posts` history with the week just planned, so the
  count can include a past post that the week screen does not show. The two screens are
  answering different questions.
- **Account** (`/profile`): header with the organisation name and
  `Managed account · N channels` (client) or `Your own account · N channels` (personal).
  Two tabs, `Managed account` / `Account` and `Profile`.
  - Account tab: `When it posts` schedule editor (per-day times, `+` / `x`), brand brief
    fields, and the channel list.
  - Profile tab: the owner's name, notification settings, and the account actions.
- **Theme switcher** (`Colour theme` group): `Stage theme`, `Paper theme`, `Navy theme`,
  `Cardboard theme`; the choice is stored in `localStorage['gr-theme']`.
- **Identity chip**: `/calendar` and `/profile` render the labelled rail, so the bottom
  shows `Dana Whitfield` / `Client work` in the demo client (`Maya Chen` / `Personal`
  otherwise). On `/week` with the inspector open the rail is a collapsed icon dock.
- **Settings alias** (`/settings`): the page is a server `redirect('/profile')`. It is not
  a screen any more; old links keep working.

## How to get to it (user POV)

1. From the week rail, click `Calendar` or `Account` (the nav labels are `Week`,
   `Calendar`, `Pillars`, `Account`). Or open `/calendar` / `/profile` directly.
2. In the calendar, step months with the two arrows and click a post chip to see it.
3. In the account, switch between the two tabs; the schedule editor is on the account tab.
4. Old bookmarks to `/settings` land on `/profile` with the same rail.

In a demo session the account is Meridian Travel (`Dana Whitfield`, `Client work`), so the
tab reads `Managed account`. In a personal session it reads `Your own account` /
`Account` and the persona is `Maya Chen`.

## Driving it with agent-browser

```powershell
# Calendar: the arrows are stable aria labels; the month label is dynamic.
agent-browser --session gr-verify open http://localhost:3100/calendar
agent-browser --session gr-verify eval "!!document.querySelector('button[aria-label=\"Previous month\"]')"
agent-browser --session gr-verify eval "!!document.querySelector('button[aria-label=\"Next month\"]')"
agent-browser --session gr-verify snapshot -i

# Account: the demo client must show the managed-account tab.
agent-browser --session gr-verify open http://localhost:3100/profile
agent-browser --session gr-verify eval "document.body.innerText.includes('Managed account')"
agent-browser --session gr-verify find role tab click --name "Profile"
agent-browser --session gr-verify find role tab click --name "Managed account"

# Settings is a redirect; check the final URL, not the page body.
agent-browser --session gr-verify open http://localhost:3100/settings
agent-browser --session gr-verify get url          # .../profile
```

The script asserts:

- `/calendar` renders with the `Previous month` button, zero console errors, zero page
  errors and no failed requests (`08-calendar.png`).
- `/profile` shows `Managed account` for the demo client (`09-profile.png`).
- `/settings` finishes on `/profile` (`10-settings-redirect.png`).
- The week's paper theme does not leak into these captures: the script resets
  `gr-theme` to `stage` after the paper probe.

## Gotchas

- **The month label is time-dependent.** Assert the arrows and the weekday grid, not
  `December 2026`; the label changes with the machine clock.
- **The count is not a week count.** Calendar includes history and planned posts; `/week`
  lists open slots. A `1 post` calendar with an empty-looking week is not a contradiction.
- **Tab labels differ by account type.** Client: `Managed account`. Personal: `Account`.
  Assert `Managed account` only after entering the demo client, as the script does.
- **`/settings` is not a screen.** It returns a redirect; a screenshot of it is a
  screenshot of `/profile`. Do not add a route-level assertion against `/settings` HTML.
- **The rail can be collapsed.** On a narrow layout the labels become icons / a dock; use
  the links' aria labels or navigate by URL rather than clicking text that may be hidden.
- **Theme is per origin.** The four swatches write `localStorage`; a fresh browser
  profile starts on the route default (`paper` on `/`, `stage` elsewhere). Screenshots
  across themes are only comparable after setting `gr-theme` explicitly.
- **Account data comes from the session.** With no session the page can render in a
  setup/empty state; the script enters the demo first so the managed account is present.
