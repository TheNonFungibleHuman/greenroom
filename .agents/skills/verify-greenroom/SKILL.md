---
name: verify-greenroom
description: "Drive the real Greenroom app (landing, demo entry, week workspace, client review, calendar and account) in a browser and capture screenshots plus verify-report.json. Use for /verify-greenroom, when proving a Greenroom UI change end to end, or when a claim about the running app needs evidence instead of inspection."
---

# Verify Greenroom

Greenroom is a Next.js 16 app in this repo. The surface a user touches is the browser
UI: `/`, `/who`, `/reading`, `/week`, `/calendar`, `/profile`, `/settings` (a redirect),
and the public review link `/r/[token]`. There is no test suite and no app-level verify
script in `package.json`; this skill is the scripted way to prove the app still works.

The helper is `scripts/verify-greenroom.ps1`. It starts the app on localhost, checks the
environment, drives every mapped journey with `agent-browser`, captures screenshots and a
machine-readable report, then tears down only what it started. Everything it writes goes
to `-OutDir`, which defaults to `%TEMP%\greenroom-verify` so a proof run does not dirty
the repository.

## Launch

Production (the shape to show someone; clean screenshots, no dev indicator):

```powershell
cd C:\Users\User\buffer-commit
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\verify-greenroom.ps1 `
  -Mode prod -SkipBuild -OutDir "$env:TEMP\greenroom-verify"
```

`-SkipBuild` uses the existing `.next` build. Drop it to run `npm run build` first; the
Doctor warns when `.next` is older than the newest file under `app/`, `components/`,
`lib/` or the root config, because a stale build proves the old code.

Development (fast edits, slower first paint, dev-only console noise):

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\verify-greenroom.ps1 `
  -Mode dev -Port 3101 -OutDir "$env:TEMP\greenroom-verify-dev"
```

Prerequisites: `npm install`, a `.env.local` with `SESSION_SECRET` set (otherwise
`lib/session.ts` throws on every request), and `agent-browser` on PATH. The script does
not use `npm run dev`: that script adds `--experimental-https` and mints a certificate
into `certificates/`. Plain HTTP is enough because Chrome accepts a `Secure` cookie from
`http://localhost` (loopback is a trustworthy origin).

What "ready" means: the script polls `http://localhost:<port>/` until it answers HTTP 200
and records the seconds in `launchSec`. It does not consider a booting process ready.
Teardown is in a `finally` block: `taskkill /PID <pid> /T /F` for the node process this
run started, `agent-browser --session <session> close`, then a port check.

**Drive over `http://localhost:<port>`, never `http://127.0.0.1:<port>`.** `/demo`
redirects to `localhost` and its cookie is host-only, so a cookie set on `127.0.0.1` is
never sent to the redirected URL and the demo session silently disappears.

## Doctor

The script runs the Doctor before it launches anything. It is read-only:

- `node` exists and is at least 20.9 (Next 16 needs it).
- `node_modules\next\dist\bin\next` exists.
- `agent-browser` exists and prints its version.
- `.env.local` exists and `SESSION_SECRET` is non-empty. Only `set` / `empty` /
  `absent` is printed and reported; the value is never read into the report.
- The chosen port is free, and the owning process is named when it is not.
- With `-SkipBuild`, `.next\BUILD_ID` exists and is newer than the newest source file.
- With `-WithImpeccable`, the shared UI gate exists at
  `~\.agents\skills\impeccable\scripts\impeccable.cmd`.

Run only the Doctor (nothing launches, no server, no browser):

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\verify-greenroom.ps1 -DoctorOnly
```

Any blocking Doctor finding stops the run before launch and is listed in `failures`.

## Drive

The script performs these journeys in this order, because loading `/` must be measured
before the demo session exists:

| Journey | Route | Expected observable |
|---|---|---|
| Landing, desktop | `/` at 1440x900 | Headline `Get client approval before Buffer.`, 0 console errors, 0 page errors, no horizontal overflow, a full-page screenshot |
| Landing, mobile | `/` at 390x844 | Same headline and clean console, `scrollWidth <= innerWidth`, viewport screenshot |
| Fresh-load cookie check | `/` | No `gr_session` cookie after a plain load (the demo door must stay POST-only) |
| Demo door | `/` or `/demo` | Clicking the landing form (or the GET fallback) lands on `/who` with a `Sample data` badge |
| Persona | `/who` | The `A client` card submits `/api/begin` and lands on `/reading` |
| Reading | `/reading` | The brand brief becomes ready (`Next: your voice`) |
| Week, first run | `/week` | The tour is open (`STEP 1 OF ...`; `innerText` applies the uppercase style), then `Skip` closes it and writes `gr-tour-v1-client` |
| Week, dismissed | `/week` | `Share with client` is visible and the header still says `Meridian Travel` (the rail is a dock at 1440) |
| Week, paper theme | `/week` | `localStorage['gr-theme']='paper'` renders `data-theme="paper"` |
| Calendar | `/calendar` | The month grid with `button[aria-label="Previous month"]` |
| Account | `/profile` | `Managed account` for the demo client, both tabs present |
| Settings alias | `/settings` | Final URL is `/profile` |
| Client review | `/r/demo` | `review.apiStatus` is 200 and the page shows `Shared schedule`; a 404 is a D1 regression |

Manual driving, once the app is up:

```powershell
agent-browser --session gr-verify open http://localhost:3100/who
agent-browser --session gr-verify snapshot -i          # refs are @e12 style
agent-browser --session gr-verify click '@e4'          # quote refs in PowerShell
agent-browser --session gr-verify find role button click --name "A client"
agent-browser --session gr-verify eval "localStorage.setItem('gr-theme','paper'); 'ok'"
agent-browser --session gr-verify screenshot "$env:TEMP\week-paper.png"
agent-browser --session gr-verify close
```

Prefer the stable handles the script uses: the `form[action="/demo"]` submit button, the
`A client` button role, the `Skip` button role, `data-tour` attributes on the week, and
the aria labels on the calendar arrows. Do not drive by coordinates or tab order.

The script launches the browser detached (`cmd.exe /c agent-browser ... open about:blank`)
and captures output only on later calls. That is not decoration: under Windows PowerShell
5.1, capturing the stdout of the call that starts the agent-browser daemon makes
PowerShell wait on the inherited pipe forever. If you write another driver, launch first
without capturing, then capture once the session exists.

## Evidence

Default evidence directory: `%TEMP%\greenroom-verify`. Pass `-OutDir` to name a run:

```
<OutDir>\
  verify-report.json      machine-readable result
  verify-summary.txt      one screen of checks, warnings and failures
  screens\*.png           one screenshot per probe, plus full-page landing shots
  logs\build.log          npm run build output (prod, no -SkipBuild)
  logs\server.log         next stdout
  logs\server.err.log     next stderr
  logs\impeccable.log     UI gate output, when -WithImpeccable is used
```

Screenshots are viewport captures named after the journey, for example
`01-landing-desktop.png`, `01-landing-desktop-full.png`, `02-landing-mobile.png`,
`03-who-demo.png`, `04-reading.png`, `05-week-tour.png`, `06-week-stage.png`,
`07-week-paper.png`, `08-calendar.png`, `09-profile.png`, `10-settings-redirect.png`,
`11-review-demo.png`.

Proof standards the report enforces:

- Every journey is the real browser path a person takes. No test-only endpoint, no
  direct database write, no internal setter. The one exception is reading
  `localStorage` to see which theme the page applied.
- Console errors are counted by `type: "error"` only; React DevTools hints and HMR
  `[HMR] connected` messages are `log`, not errors. Page errors come from CDP
  `errors`, not the console buffer. A request at status >= 400 is a failure unless it
  is `/api/review/demo*`; the review check asserts those statuses explicitly and names
  the D1 regression instead of double-reporting it.
- The landing cookie check is a real assertion: a fresh browser, cleared cookies, one
  navigation to `/`, then `cookies get`. Any `gr_session` there is a D2 regression.
- The week account check proves the session survived the demo door: if `/demo` replaced
  the session instead of merging, the week header flips from Meridian Travel to Maya Chen
  and the check fails.
- The review link is checked at both layers. `review.apiStatus`, `lightStatus` and
  `invalidTokenStatus` are in the report; the page must agree with the API. At 200 it
  must show the review month (`Shared schedule`); a 404 (the old D1 failure) fails the
  run and the page shows `This link did not open`. The `/api/review/demo*` requests are
  allowlisted from the generic failed-request counter so the explicit status assertion
  names the problem instead of reporting it twice.

Exit code is `0` only when `failures` is empty. Warnings do not fail the run. A stale
build behind `-SkipBuild` is a warning, but do not trust its screenshots: rerun without
`-SkipBuild` before believing them.

Evidence survives teardown by construction. Cleanup kills processes and closes the
browser session; it never deletes `-OutDir`, and it re-checks every screenshot path after
teardown. The report is written after cleanup.

## Cleanup

The `finally` block is the only cleanup path, so a failed probe still tears down:

1. If this run started a server, `taskkill /PID <pid> /T /F`. The `/T` matters:
   Turbopack workers survive a plain kill and keep the port bound.
2. Poll the port for up to 20 seconds and report `cleanup.portFree`.
3. `agent-browser --session gr-verify close`, then poll `agent-browser session list`
   until the session name is gone and report `cleanup.sessionGone`.
4. Re-check every `screens\*.png` captured by this run.

Never kill by process name. This repo is often shared with other agents running
`next dev` or `next build`; kill only the PID the script reports. If a run was
interrupted hard, clean up manually:

```powershell
taskkill /PID <pid> /T /F
agent-browser --session gr-verify close
Get-NetTCPConnection -LocalPort 3100 -State Listen
```

If the port is owned by something else, kill nothing: pick `-Port 3101` (or another free
port) and run again. The base URL follows the port.

## Helpers

```powershell
# Full proof, existing build, evidence in TEMP
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\verify-greenroom.ps1 `
  -Mode prod -SkipBuild -OutDir "$env:TEMP\gr-verify-proof"

# Rebuild first (use when .next is missing or older than source)
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\verify-greenroom.ps1 `
  -Mode prod -OutDir "$env:TEMP\gr-verify-build"

# Read-only environment check
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\verify-greenroom.ps1 -DoctorOnly

# Include the shared UI gate
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\verify-greenroom.ps1 `
  -Mode prod -SkipBuild -WithImpeccable
```

Read the result without opening the screenshots:

```powershell
$r = Get-Content "$env:TEMP\gr-verify-proof\verify-report.json" -Raw | ConvertFrom-Json
$r.result
$r.checks | Format-Table name, path, httpStatus, consoleErrors, pageErrors, failedRequests, theme -AutoSize
$r.review
$r.failures
$r.warnings
$r.cleanup
```

Flags: `-Mode dev|prod`, `-Port <n>` (default 3100), `-Session <name>` (default
`gr-verify`), `-OutDir <path>`, `-SkipBuild`, `-WithImpeccable`, `-DoctorOnly`.

Two practical notes:

- Keep the helper pure ASCII. Windows PowerShell 5.1 reads a BOM-less `.ps1` as ANSI; a
  single em dash in a string has produced a wall of parse errors on this repo.
- Google Fonts are an external dependency of every page. With no network the pages still
  render, but in fallback type; screenshots then are evidence of layout, not typography.
