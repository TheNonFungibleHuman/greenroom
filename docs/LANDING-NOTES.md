# Landing redesign notes

The Greenroom landing page (`app/page.tsx`), redesigned in Persuade mode under hallmark, design-taste-frontend and impeccable, following `docs/landing-redesign-brief.md`.

## Hallmark's Picks

```
genre:      editorial
shape:      Narrative Workflow
draw:       ef3932 (design-taste-frontend direction: one-motif)
theme:      brand: Greenroom's four themes (paper default on /, stage, navy, cardboard)
posture:    restrained
hero:       Poster: a full-bleed monochrome photo behind the head, with the waiting post on the right
nav:        wordmark on the left; theme switcher, Demo, Sign in and a quiet Sign up on the right
footer:     short colophon: Buffer API line and three links
job:        sign up
imagery:    3 screenshots of the real product (Meridian Travel demo, 2x) + 1 generated hero photo (monochrome doorway)
signature:  the post that waits: hero (waiting), section 3 (passing), section 8 (passed, quiet)
sections:   8: hero, approval scattered across tools, the four-step loop, the client link, preflight + Write one, two modes, three refusals, close
words:      427 visible on the page (cap 450); "AI" twice (both in section 5), zero in the hero
Sweep:      sloplint: clean. 0 FAIL, 0 REFLEX, 0 WARN across 4 file(s) and 1 URL(s).
```

## The three references, as used

- **Linear (the product treated with respect).** The hero shows one object: the real waiting post on a calm ground. Motion appears only where it explains something (approving the post, switching stages). The full-bleed photo is a quiet monochrome doorway, a nod to the Greenroom logo. It sits behind the content as atmosphere, not as a second picture.
- **Amie (the calendar as a warm object).** Rounded panels, tonal surfaces instead of boxed borders, and one playful moment: the hero's `Approve post` button. Pressing it rewrites the post to add Porto, switches the lamp from waiting to approved, and changes the status from `Draft in Buffer` to `Queued in Buffer`.
- **Stripe (the teaching rhythm).** Each section makes one claim and shows one real artefact: the client-link capture, the preflight capture, the Write one capture and the stage panel. The section backgrounds alternate (ground, surface, surface-2) and no two neighbouring sections use the same layout.

## Material decision

- **Proof:** three real 2x captures from the local `/demo` workspace, each labelled as demo in its caption: `client-review.png` (client review link), `preflight-editor.png` (Threads preflight) and `composer-multi.png` (the manual Write one view with LinkedIn, X and Threads previews side by side, added at your request). The page has no metrics, testimonials, logos or case studies.
- **Hero photo:** at your request, a monochrome photo of an empty doorway was generated with Nano Banana (`public/landing/hero-greenroom.png`, 1376×768). It contains no text and no people. CSS adapts it to each theme: greyscale + `multiply` on paper and cardboard, `invert` + `screen` on stage and navy. A scrim in each theme's own ground colour sits behind the copy. Every colour comes from the tokens in `app/globals.css`.
- **Price:** "Free to use", stated twice. The page mentions no plans and no tiers.
- **Audience:** a solo freelancer with one or two clients. The "Just me" mode is covered in section 6.
- **Verbatim copy:** none required. The copy follows the product's own voice: second person, concrete.

## Contrast fix

Navy's `--accent` (`#ff5a36`) with `--accent-ink` (`#ffffff`) came to 3.10:1. I added `--btn-ink` to each theme, set to `#08172b` on navy and to `var(--accent-ink)` on the others. The existing tokens are unchanged. Measured button contrast: paper 8.92, stage 9.93, navy 5.80, cardboard 10.36.

## Reflex gates waived

None. 0 waivers.

## Verification, last run

- `pnpm typecheck`: exit 0
- `pnpm build`: exit 0
- `impeccable detect`: `[]`
- tasteskill lint: 0 FAIL, 0 WARN
- sloplint `--render`: clean, 0 FAIL, 0 REFLEX, 0 WARN
- Routes: `/` 200, `/signin` 200, `/signup` 200, `/demo` 307 (redirects into the demo session). The signed-in redirect to `/week` in `app/page.tsx` is unchanged.
- Screenshots: `.audit/landing-shots/`, four themes at 1280×800 and 390×844, plus full-page captures in paper.

## Next, with another day

Run a fresh-context finish review on the Option A hero against real visitors' first five seconds. Then make a 2x hero photo (2400px or wider), so the backdrop stays sharp on 1920px screens.
