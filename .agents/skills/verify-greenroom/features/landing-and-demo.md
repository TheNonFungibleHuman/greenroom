# Landing page, demo door and persona chooser

The public front door of Greenroom. A visitor reads the pitch, enters the seeded demo,
and picks whether the account is their own or a client's. That choice decides the rest of
the app: a client account holds posts for approval and shows the review link; a personal
account goes straight to the Buffer queue.

## Sub-features

- **Landing** (`/`): hero (`Get client approval before Buffer.`), the four theme swatches
  (`Stage theme`, `Paper theme`, `Navy theme`, `Cardboard theme`), the `Demo`, `Sign in`
  and `Sign up` nav, the "Approval breaks in threads and docs", "One link, and no Buffer
  account", "Every channel previewed and checked", "Client gate or your own queue" and
  "Three things Greenroom will not do" sections, a closing CTA, and a footer.
- **Demo door** (`POST /demo`): the nav `Demo` button and the three
  `Try the live demo` buttons are form submits, not links. The route writes
  `{ mode: 'demo' }` into the session with `patchSession` and answers `303` to `/who`.
  A plain `GET /demo` is `405` (the route exports `POST` only).
- **Persona chooser** (`/who`): two cards. `Just me` posts `as=personal`; `A client`
  posts `as=client` to `/api/begin`, which answers `303` to `/reading`. In a demo session
  the header shows the amber `Sample data` badge.
- **Landing chrome**: on `/` the default skin is `paper` (cream). Every other route
  defaults to `stage` (dark); the chosen skin lives in `localStorage['gr-theme']`.

## How to get to it (user POV)

1. Open `http://localhost:3100/`.
2. Click the nav `Demo` button, or `Try the live demo` in the hero, the middle section or
   the footer. The browser POSTs `/demo` and lands on `/who`.
3. On `/who`, choose `A client` (the `Continue` card under "Send one link..."). The app
   lands on `/reading` with the seeded Meridian Travel brief.

A returning visitor with a demo session can open `/who` directly. The demo is also the
only account type for which `/week` shows the `Share with client` gate.

## Driving it with agent-browser

```powershell
agent-browser --session gr-verify open http://localhost:3100/
agent-browser --session gr-verify set viewport 1440 900
agent-browser --session gr-verify snapshot -i

# The door is a POST form. Click the first submit button, not a link.
agent-browser --session gr-verify find first 'form[action="/demo"] button[type="submit"]' click
agent-browser --session gr-verify get url                      # .../who
agent-browser --session gr-verify eval "document.body.innerText.includes('Sample data')"

# Choose the client persona (a submit button inside a POST form to /api/begin).
agent-browser --session gr-verify find role button click --name "A client"
agent-browser --session gr-verify get url                      # .../reading
```

The script chooses the path automatically so it stays green before and after the D2 fix:

```powershell
# What it evaluates on /
agent-browser --session gr-verify eval '!!document.querySelector(''form[action="/demo"] button[type="submit"]'')'
# true  -> click the form (POST /demo, the current shape)
# false -> open /demo directly (legacy GET door, 307 -> /who)
```

For the mobile landing probe it uses `set viewport 390 844` and then evaluates
`JSON.stringify({scrollWidth:document.documentElement.scrollWidth,innerWidth:window.innerWidth})`.
The check is `scrollWidth <= innerWidth`.

Fresh-load cookie assertion (the D2 guard):

```powershell
agent-browser --session gr-verify cookies clear
agent-browser --session gr-verify open http://localhost:3100/
agent-browser --session gr-verify cookies --json
```

The JSON must contain no cookie named `gr_session`. A demo session only exists after the
form POST.

## Gotchas

- **D2 history.** `/demo` used to be a `GET` that replaced the whole session, and the
  landing page's `<Link href="/demo">` prefetches made merely loading `/` enter demo mode
  and drop the chosen account type. The current route is `POST` only and merges with
  `patchSession`; the script asserts both facts. If a page load ever writes `gr_session`,
  the report fails with a D2 regression, not a warning.
- **Several forms, one door.** The landing renders `Demo` in the nav and
  `Try the live demo` in the hero, the middle section and the footer, all inside
  `form[action="/demo"]`. The verifier clicks the hero button by its accessible name and
  falls back to the nav button; a CSS selector with several matches would be ambiguous.
- **Host origin.** `/demo` redirects to `localhost` and its cookie is host-only. Entering
  at `127.0.0.1` sets a cookie for the wrong host and the demo silently disappears after
  the redirect. Use `localhost` for every navigation.
- **GET /demo is 405 now.** That is correct, not a broken page. The script records the
  status (`demoDoorGet` in the report) and only warns when it sees the old `307`.
- **Mobile is CSS-only.** `set viewport 390 844` does not emulate a phone user agent or
  touch. It is a layout-overflow check, not a mobile-browser test.
- **Fonts are external.** Every page pulls Google Fonts. Without network the page still
  renders but in fallback type; screenshots then prove layout, not typography.
- **The `Sample data` badge is only on `/who`.** On `/week` the demo is visible through
  the `Meridian Travel` header and the client-only `Share with client` action; the rail
  is a collapsed icon dock at 1440x900.
