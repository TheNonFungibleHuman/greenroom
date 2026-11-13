# Greenroom — design contract

canvas: doop
doop: VEJ4Jizc1D
handoff: handoff/page.html
move: direction — three directions drawn as one system each, one chosen for its device rather than its styling
directions: A — Call sheet, B — Cue light, C — Wayfinding
chosen: B — Cue light — the lamp is not decoration, it is the approval state: amber in review, green approved, red blocked. That makes state the product's visual language instead of a label, and it is the only one of the three that is a device rather than a treatment. The owner also asked for switchable skins in the Linktree spirit, so the direction ships as one structure with four palettes.
frames: Direction A — Call sheet, Direction B — Cue light, Direction C — Wayfinding, Flow 1 — Reading history (loading), Flow 2 — Your voice, Flow 3 — Pillars, Flow 4 — Your real schedule, Flow 5 — Shape the week (mix), Week — Stage (default theme), Flow 6 — Client review (anonymous link), Themes — four skins
responsive: fluid — the frames are fixed 1440 artboards because that is the workspace's real width, but the build must reflow to a single column at 390 with the preflight drawer becoming a sheet
renders: Direction A — Call sheet=.audit/.spine/images/1794566003743-ifudzd.png, Direction B — Cue light=.audit/.spine/images/1794566005433-0bdzt8.png, Direction C — Wayfinding=.audit/.spine/images/1794566007348-lp14jv.png, Flow 1 — Reading history (loading)=.audit/.spine/images/1794567689301-oyqgbz.png, Flow 2 — Your voice=.audit/.spine/images/1794567690271-e4lpp3.png, Flow 3 — Pillars=.audit/.spine/images/1794567938366-pajk3x.png, Flow 4 — Your real schedule=.audit/.spine/images/1794567692083-nznh8c.png, Flow 5 — Shape the week (mix)=.audit/.spine/images/1794567939302-vlg6sd.png, Week — Stage (default theme)=.audit/.spine/images/1794567335841-ey8h01.png, Flow 6 — Client review (anonymous link)=.audit/.spine/images/1794567940164-y5u5xw.png, Themes — four skins=.audit/.spine/images/1794567337102-bvp1ng.png
look: inspo — Pairio (https://onepagelove.com/pairio) for the type-first, one-accent register; the palette, structure and theme system are Greenroom's own
assets: none — this product is text and state. Posts are prose, the cue lamp is the only mark, and no photograph would tell the truth about a workspace

## Directions

Three were drawn as the same masthead, the same post card and the same chips, so the
comparison was of systems rather than of content.

- **A — Call sheet** — warm paper `#F6F3EC`, forest `#1D4B3C`, Newsreader serif. Printed run-of-show.
- **B — Cue light** — green-black `#0D1310`, amber lamp `#E9B44C`, Archivo. The stage door; every post carries a lamp.
- **C — Wayfinding** — navy `#10305A`, coral `#FF5A36`, Anton. Backstage signage.

## The flow, screen by screen

The build implements this order. Each frame below is a screen, not a section.

| # | Frame | id | What it decides |
|---|---|---|---|
| 1 | Flow 1 — Reading history | `sqezL6bIX0` | The loading state: what we are doing, per channel, with counts that add up to the total |
| 2 | Flow 2 — Your voice | `Rsx1u_Mj8e` | The voice reveal, and the first place the user corrects us |
| 3 | Flow 3 — Pillars | `IHYayt_vB9` | Editable pillars with counts and share, plus the mix bar |
| 4 | Flow 4 — Your real schedule | `qmDB6qzZ2y` | The week as it actually is, from `postingSchedule`; paused days shown, not hidden |
| 5 | Flow 5 — Shape the week | `Mci6rMnkFZ` | The mix dial and the six slots it produces |
| 6 | Week — Stage | `hMoJx9gSRr` | The product's home: week, preflight drawer, mix strip |
| 7 | Flow 6 — Client review | `PJkJT2sO8P` | The anonymous gate: post, thread, comment, approve |
| 8 | Themes — four skins | `T3OS6pw23p` | One structure, four palettes, status colours checked in each |

Direction tiles: A `6Enle83sfF`, B `W0Tsc30oAH`, C `BNUKDsNKpr`.

## Renders

Direction tiles (drawn before the page, so older by design):

- A — `.audit/.spine/images/1794566003743-ifudzd.png`
- B — `.audit/.spine/images/1794566005433-0bdzt8.png`
- C — `.audit/.spine/images/1794566007348-lp14jv.png`

Exported after the handoff:

- Week — Stage, 1440×1000 @2x — `.audit/.spine/images/1794567335841-ey8h01.png`
- Themes — four skins, 1440×380 @2x — `.audit/.spine/images/1794567337102-bvp1ng.png`
- Flow 1 — Reading, 1440×900 — `.audit/.spine/images/1794567689301-oyqgbz.png`
- Flow 2 — Your voice, 1440×900 — `.audit/.spine/images/1794567690271-e4lpp3.png`
- Flow 3 — Pillars, 1440×900 — `.audit/.spine/images/1794567938366-pajk3x.png`
- Flow 4 — Schedule, 1440×900 — `.audit/.spine/images/1794567692083-nznh8c.png`
- Flow 5 — Shape the week, 1440×580 — `.audit/.spine/images/1794567939302-vlg6sd.png`
- Flow 6 — Client review, 1440×580 — `.audit/.spine/images/1794567940164-y5u5xw.png`

Widest render: 1440px.

## The idea

> On this page, **the stage door's cue light** becomes **the approval state of every post**.

A greenroom is the room you wait in before you go on. The one object in that room that
matters is the light above the door: it tells you whether you are cleared. Greenroom's whole
job is answering that question for a week of posts, so the light is the interface.

The live thing: **the preflight ruler**. One track, the text as a filled bar, a tick where each
selected channel's limit falls, and the fill turns from green to red the moment it passes one.
It answers "will this actually go out" without a single number being read.

## Tokens

One structure, four skins. Every value is a canvas token; the theme is switched with
`data-doop-theme`. Nothing is duplicated per skin.

| Token | Stage (default) | Paper | Navy | Cardboard |
|---|---|---|---|---|
| `--color-ground` | `#0D1310` | `#F6F3EC` | `#10305A` | `#C6AE86` |
| `--color-surface` | `#131B16` | `#FBF8F2` | `#173B69` | `#D3BE9C` |
| `--color-surface-2` | `#1B2520` | `#EFEBE2` | `#1E467A` | `#B99F78` |
| `--color-line` | `#26332C` | `#E0D8C9` | `#2A5288` | `#A88E68` |
| `--color-ink` | `#E8EDE9` | `#17140F` | `#F1F3F6` | `#221A11` |
| `--color-ink-muted` | `#93A29A` | `#6A6258` | `#A7B8D0` | `#57462F` |
| `--color-ink-subtle` | `#6E7D74` | `#8C8377` | `#8298B6` | `#6F5A3C` |
| `--color-accent` | `#E9B44C` | `#1D4B3C` | `#FF5A36` | `#1F3A5F` |
| `--color-ok` | `#52B788` | `#2E7D4F` | `#3FCB8E` | `#3F6B3A` |
| `--color-stop` | `#E2564A` | `#B3402F` | `#FF8A7B` | `#A8321F` |

Accent discipline: one chromatic note per skin. It marks the cue lamp, the primary action and
the mix bar — never a surface fill. `ok` and `stop` are status only.

## Type

Two families, no more.

- `--font-display` **Archivo** — headings, labels, buttons, metadata.
- `--font-prose` **Newsreader** — post bodies and the preflight excerpt. Posts are prose and are set like prose; this is the one thing carried over from direction A.

Scale: `--text-xs` 12.5 · `--text-sm` 13.5 · `--text-base` 15 · `--text-md` 17 · `--text-lg` 21 ·
`--text-xl` 26 · `--text-2xl` 34 · `--text-3xl` 46.

## Icons

Real platform marks, never hand-drawn and never emoji: LinkedIn `mdi:linkedin`, X
`ri:twitter-x-fill`, Instagram `mdi:instagram`, Threads `iconoven:threads`, Bluesky
`line-md:bluesky-filled`, all from Iconify via Doop.

In the build they must be applied as a CSS mask with `background: currentColor`, not as a
recoloured `<img>` — the canvas frames use a fixed hex, but the four themes need the mark to
inherit ink or it will be frozen grey on the Paper and Cardboard skins.

## Spacing

A 4px base, named `--spacing-2` (8) through `--spacing-12` (48). Card padding 15–18px, panel
padding 20–24px, gap inside a card 6–9px, gap between cards 10px, gap between page columns 24–36px,
page padding 30–40px. Nothing distinct sits closer than 6px. Rows inside a repeated list share one
lane: every trailing value is right-aligned to the same edge, every trailing action occupies the same
fixed width, so a column of percentages is a column.

## Motion

Three moves, each communicating state, none decorating.

- **The lamp** — a 180ms colour transition when a post changes state. The only chromatic motion in the product.
- **The plan filling** — drafts fade and rise 8px over 240ms, staggered 40ms, as they land in their slots. This is the delight moment and it happens once per week.
- **The ruler** — the fill width eases over 220ms as text changes, so crossing a tick reads as an event rather than a jump.

Under `prefers-reduced-motion` all three become instant state changes with no travel; nothing is hidden behind an animation.

## Viewports

- **1280 and up** — three columns: rail 236px, week flexible, preflight 400px.
- **900–1279** — the preflight collapses to a sheet opened from the selected post; the rail narrows to icons at 64px.
- **Below 900** — single column; the rail becomes a top bar and the preflight is a full-height sheet over the week.
- Minimum supported width 390px. The handoff frames are 1440 because that is the workspace's real width; the build reflows rather than scaling the artboard.

## States

Five states, each with a screen or a defined place in one. The build implements all five.

**Empty** — a week with nothing planned (the Wed/Sat/Sun rows in the Week frame) shows open slots, and the primary action becomes "Plan my week"; a new account with no history skips Flow 2 entirely and says so rather than inventing a voice. **Loading** — Flow 1 is the loading state, per channel, with counts that sum to the total; the Week frame renders skeleton rows while a plan is being generated. **Error** — an expired token or an unreachable API surfaces a plain sentence and the next step, never a stack trace; a failed mutation shows Buffer's own typed `message` beside the post it belongs to. **At limit** — a channel whose `dailyPostingLimits` reports `isAtLimit` is marked on the slot itself and the preflight refuses to send to it. **Duplicate** — if the same text is already queued on that channel, the preflight flags it before creation rather than letting Buffer's duplicate detection reject it later.

## What this contract refuses

- A second accent, gradients, drop shadows at rest, glass, or any decoration that is not state.
- Numbers as the primary readout. The ruler answers first; the character count is a footnote.
- A theme that changes structure. Skins change colour only — the lamp, the ruler and the grid are identical in all four.
- Any claim of measurement we do not have. The suggested mix is labelled a starting point in the copy itself.
