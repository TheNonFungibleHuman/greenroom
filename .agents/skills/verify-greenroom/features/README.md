# Greenroom feature map

Greenroom is the browser app in this repo: a week planner that gets a client's approval
before anything is handed to Buffer. This map is the maintained list of what a user can
reach, how to drive it, and what proves it works. It is written for an agent reading it
cold, not for a first-time human.

The executable half is `scripts/verify-greenroom.ps1`. It drives every feature below in
one run and writes `verify-report.json`, `verify-summary.txt` and screenshots to
`-OutDir` (default `%TEMP%\greenroom-verify`). The four documents here explain what each
probe is proving, which selectors are stable, and which failures are known.

| # | Feature | Routes | Doc |
|---|---|---|---|
| 1 | Landing page, demo door, persona chooser | `/`, `/demo` (POST), `/who` | [landing-and-demo.md](landing-and-demo.md) |
| 2 | Week workspace: tour, plan, edit, share, themes | `/week` | [week-workspace.md](week-workspace.md) |
| 3 | Client review link | `/r/[token]`, `/api/review/[token]` | [client-review.md](client-review.md) |
| 4 | Calendar, account, settings alias | `/calendar`, `/profile`, `/settings` | [calendar-and-account.md](calendar-and-account.md) |

## Running the whole map

```powershell
cd C:\Users\User\buffer-commit
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\verify-greenroom.ps1 `
  -Mode prod -SkipBuild -OutDir "$env:TEMP\greenroom-verify"
```

`failures` is empty only when every journey passed. `warnings` is where non-blocking
observations live (a stale build used with `-SkipBuild`, the deprecated GET demo door).
Read the report before reading screenshots:

```powershell
$r = Get-Content "$env:TEMP\greenroom-verify\verify-report.json" -Raw | ConvertFrom-Json
$r.result
$r.checks | Format-Table name, path, httpStatus, consoleErrors, pageErrors, failedRequests, theme -AutoSize
```

## Map conventions

- Paths are relative to `http://localhost:<port>`; never drive `127.0.0.1` (the demo
  redirect and its host-only cookie require `localhost`).
- The demo client persona is `Meridian Travel`, owner `Dana Whitfield`, account type
  `client`. The personal persona is `Maya Chen`.
- User-facing copy is quoted exactly as it renders; it is the stable handle for the
  tour and for the assertions.
- A defect that was fixed keeps its history in the feature doc and becomes an assertion
  in the script (D1 and D2 both work this way). A warning is for something that does not
  invalidate the run, never for a broken user path.

## Keeping it honest

Use the `maintain-verification-skill` flow after a feature changes: re-read the routes and
copy, drive the affected feature in a live session, and update the doc that lied. A doc
that names a selector the app no longer renders is worse than no doc.
