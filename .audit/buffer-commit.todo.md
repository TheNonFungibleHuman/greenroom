# buffer-commit — build todo

Build root: `C:\Users\User\buffer-commit`
Product: Greenroom — plan a week, check it against every channel, get it approved, land it in Buffer.

Verify command: `node ./node_modules/typescript/bin/tsc --noEmit && node ./node_modules/next/dist/bin/next build`

## Done before this file

- [x] PRD (`.audit/prd/buffer-commit.md`)
- [x] Design contract (`.audit/DESIGN.md`) with 15 frames and renders
- [x] Spec (`.audit/specs/buffer-commit.md`)

## Frontier

- [x] T1 — Scaffold, tokens, four themes, shell
- [x] T2 — Buffer OAuth: PKCE, encrypted cookie session, single-flight refresh
- [x] T3 — Read layer: org, channels, schedule, posts, typed errors, rate headers
- [x] T4 — Seed brand and demo/real switch
- [x] T5 — Account type, right after connecting
- [x] T6 — Onboarding: reading → voice → pillars → schedule
- [x] T7 — Plan the week: slots, mix, one draft per slot inside its limit
- [x] T8 — Visuals: AI flags missing images, upload + URL, reachability check
- [x] T9 — Week screen, agent thread with working states and chat, week nav
- [x] T10 — Preflight per channel: tabs, ruler, checks, inline edit
- [x] T11 — Share link (signed token, no account needed)
- [x] T12 — Approval gate: notes with mention, promote to scheduled posts
- [ ] T13 — Calendar month view (nav link removed until it exists)
- [ ] T14 — States pass: empty, loading, error, at-limit, duplicate — reachable, some not yet drawn
- [ ] T15 — Deploy and verify against a real Buffer account (blocked on the redirect URI)

## Open blockers

- Production redirect URI not registered on the Buffer app client. Only `https://localhost:3000/callback`
  is registered; `https://greenroom-buffer.vercel.app/callback` is rejected by Buffer.
- No Vercel Blob store attached, so image upload returns 501 and the UI falls back to a URL.

## Log

- 2026-11-13 — spine: intake → grill → prd → design → spec → tickets → build. Canvas `VEJ4Jizc1D`, 15 frames, all rendered.
- 2026-11-13 — deployed to https://greenroom-buffer.vercel.app; demo flow driven end to end in a real browser.
- 2026-11-13 — verify run: `tsc --noEmit` exit 0, `next build` exit 0 (15 routes). Clean.
