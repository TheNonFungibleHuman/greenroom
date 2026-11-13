# Buffer Commit — rules, judging signals, and demand evidence

Research compiled from Buffer's own published pages, the public Typeform definitions behind the
register/submit pages, Buffer's developer handbook, Buffer's four API case studies, and Buffer's
public suggestions board.

Sources read in full: `/api/commit`, `/api/commit/terms`, `/api/commit/register`,
`/api/commit/submit`, `/resources/buffer-commit`, the four case studies, `/b/*` boards on
`suggestions.buffer.com`, `developers.buffer.com`, and the Buffer Commit Developer Handbook.

Terms page is stamped **"Last updated October 13, 2026"**.

> **Note on location.** The build spine refuses writes under `docs/` while the build is at the
> `intake` phase ("a page written before its PRD is a guess"). This brief is research input to the
> grill, so it lives in `.audit/research/`. Move it to `docs/buffer/commit-brief.md` once the spine
> reaches `prd`, or advance the spine and re-run the copy.

---

## Eligibility and hard rules

### Who can enter

> "Buffer Commit ("the Contest") is a build contest hosted by Buffer, Inc., 2443 Fillmore Street
> #380-7163, San Francisco, CA 94115, United States ("Buffer," "host," "we," "us"), open to
> individual developers or teams of developers building third-party applications or integrations
> on the Buffer API ("Entrant"). There is one entry track: apps and integrations built on the
> Buffer API."

- **Age:** "Entrants must be 18 years of age or older, or the age of majority where they live,
  whichever is older, as of the date of Submission."
- **Account:** "A Buffer account is required to participate. Entrants may use a free or a paid
  Buffer account, and no paid plan or purchase is required."
- **Team size:** "Entrants may participate individually or as part of a team, of any size." Team
  size is explicitly **not** a scoring factor (see Judging).
- **One team per person:** "Each individual may be a member of only one team."
- **Multiple entries:** "each individual or team may submit more than one Project, provided each
  Submission is unique and substantially different from that individual's or team's other
  Submissions, as determined by Buffer in its sole discretion." But: "Each participating
  individual … may only be part of one Build Winner."
- **Geography — hard exclusion:** "The Contest is not open to legal residents of Quebec (Canada),
  Cuba, Iran, North Korea, Syria, Sudan, Belarus, Myanmar, China, the Crimea region, Russia, the
  so-called Donetsk People's Republic or Luhansk People's Republic, or any other country or region
  subject to comprehensive US trade sanctions administered by the US Treasury's Office of Foreign
  Assets Control (OFAC). Residents of these regions may not register, submit, or receive any prize
  or participation perk."
- **Buffer employees:** "Employees and contractors of Buffer, and members of their immediate
  families and households, are not eligible to win any prize. Buffer team members may build and
  submit Projects alongside participants and will receive an honorary badge, but they are not
  eligible for any prize or participation perk."

### The four technical requirements that make a submission valid

Quoted verbatim from §3:

> "To be eligible, a submitted Project must be publicly available at the time of Submission and
> through the judging period, must be connectable to a Buffer account, must authenticate users
> through Buffer OAuth, and must make at least one successful call to the Buffer API. The Project
> must also comply with Buffer's API terms of use and rate limits, and with the terms and policies
> of any third-party platform it connects to. It must not contain malicious code, and must not
> collect, store, or use any person's data beyond what the Project needs to function or without
> that person's consent. Submissions that do not meet these requirements by the close of the
> Submission Window are ineligible and will not be considered for a prize."

Flattened into a checklist:

| Requirement | Detail |
|---|---|
| Publicly available | At submission **and** "through the judging period". "Submissions must remain live throughout the judging period." |
| Connectable | "must be connectable to a Buffer account" |
| **Buffer OAuth** | "must authenticate users through Buffer OAuth" — not an API key, not a personal token |
| **≥1 successful API call** | "must make at least one successful call to the Buffer API" |
| API terms + rate limits | Must comply |
| Third-party platform terms | Must comply |
| No malicious code | Absolute |
| Data minimisation + consent | "must not collect, store, or use any person's data beyond what the Project needs to function or without that person's consent" |
| Client ID disclosed | Required in the submission form (see next section) |

Buffer also reserves the right to test: "Buffer may access, test, and review any Project,
including by using Buffer test accounts."

### Pre-existing projects — allowed, with a carve-out

> "Entrants may also submit an existing Project, created in part prior to the Build Window,
> provided the Submission clearly identifies the new functionality built during the Build
> Window. Only the new elements of the Project will be considered for a prize."

And from the Submission steps: "Existing projects are welcome, but they have to demonstrate what
was added during the build window."

This is the single most important rule for a team that already has code: pre-existing code does not
disqualify you, but it earns you nothing. The judged surface is what was built Oct 28 – Nov 13. The
main page FAQ repeats it: "Yes, as long as you clearly identify what you built during the contest
window. Only the new work is judged."

### Windows and dates (Pacific Time)

| Milestone | Date |
|---|---|
| Registration Window | Oct 15, 2026 12:01am PT → Nov 13, 2026 11:59pm PT |
| Build Window | Oct 28, 2026 12:01am PT → Nov 13, 2026 11:59pm PT |
| Submission Window | Oct 28, 2026 12:01am PT → Nov 13, 2026 11:59pm PT |
| Live Q&A (Zoom) | Oct 27, 11am ET |
| Judging begins | Nov 16 |
| Winners notified | ~Dec 4–7 |
| Winners announced / gallery opens | Dec 7 |

> "Submissions received after the close of the Submission Window will not be eligible."
> "Buffer is the sole timekeeper for the Contest and reserves the right to change the applicable
> time periods in its sole discretion."

Note the registration window opens **13 days before** the build window. Registering early costs
nothing and buys eligibility; the build window is what gates judged work.

### IP: you keep it, they get a licence

> "Entrants retain full ownership of their Submission, including all associated intellectual
> property. Buffer does not claim any ownership interest in, or take any equity stake in, any
> Submission."

What you grant:

> "By entering, each Entrant grants Buffer a non-exclusive, worldwide, fully paid, perpetual,
> transferable, royalty-free license to display, reproduce, promote, and otherwise use the
> Submission, including its name, description, demonstration video, and screenshots, in connection
> with the Contest, the post-Contest gallery, the wrap-up blog post, and Buffer's marketing."

Warranties you make: the work is "their own original work (including any portions created with the
help of AI tools, which the Entrant has the right to submit)", non-infringing, contains no
third-party confidential information, and you have employer permission to enter and receive a
prize. Note the AI clause — AI-assisted builds are explicitly contemplated and permitted.

Also: "**No confidentiality.** Buffer has no obligation to keep any Submission confidential. Buffer
may already be developing, or may later develop, features or products similar to a Submission, and
nothing in these terms restricts Buffer from doing so."

**Name/branding rule:** "Entrants may reference Buffer and the Buffer API in describing their
Submission, for example 'built on the Buffer API.' Entrants should not name or present a Submission
in a way that could reasonably lead a customer to believe it is an official Buffer product, or that
it is endorsed by or affiliated with Buffer, beyond its participation in the Contest." Buffer "reserves
the right to request a name or presentation change if a Submission creates confusion about its
official status."

### Disqualification conditions

Grounds stated in the terms:

1. **Failing any §3 project requirement** — not public through judging, no OAuth, no successful API
   call, API/rate-limit violations, third-party platform violations, malicious code, over-collection
   of data. "Submissions that do not meet these requirements by the close of the Submission Window
   are ineligible."
2. **Late submission** — after Nov 13, 11:59pm PT.
3. **Registration mismatch** — "Registrations that cannot be matched to a Buffer account may be
   deemed invalid." Registering with an email that is not your own verified Buffer account is
   grounds for invalidation.
4. **Unverifiable ownership/originality** — "in the event a Submission is selected as a winning
   Entry, and Entrant's ownership, rights and the originality of the Entry cannot be verified to the
   satisfaction of Buffer or is in any other way ineligible, Buffer may select an alternate winner."
5. **Conduct** — "Buffer reserves the right to disqualify any participant whom Buffer reasonably
   suspects of tampering with the Contest Website or the entry process, violating these rules,
   engaging in fraud or attempted fraud, or acting in an unsportsmanlike or disruptive manner."
6. **Non-response after winning** — "Winners are required to respond to Buffer communication about
   awarded prizes within 10 days after the winners are announced. After 10 days, Buffer may award
   unclaimed prizes to runner-up Submissions."
7. **Paperwork failure** — failure to sign/return the affidavit of eligibility, liability release,
   publicity release, or tax forms "may result in disqualification and the selection of an alternate
   winner."
8. **Not substantially different** — multiple submissions from one entrant that are not "unique and
   substantially different."

### Prizes

- **$25,600 total cash pool** = "10% of Buffer's net profit for August 2026", split across up to 16
  winners → "**$1,600 (USD) or more** depending on the number of Build Winners selected."
- **Commit Award** (up to 16): cash share + gallery listing + mention in the wrap-up blog post +
  "an invitation to one virtual group session of approximately 90 minutes with Buffer's CEO and the
  other winners" + one year of Buffer Essentials (or current paid plan covered).
- **Delight Award** (up to 3 of the Build Winners): Buffer swag (~$60), chosen by Buffer's design
  team for "the most distinctive user experience".
- **Build-in-Public Award** (up to 3 of the Build Winners): Buffer swag (~$60), chosen by Buffer's
  content team.
- **Participation perk:** "Every Entrant who submits an eligible Submission receives a Buffer Commit
  cap (approximate retail value $15), whether or not the Submission wins."
- Cash paid via Bill.com, requires W-9 (US) or W-8BEN (non-US); no tax withholding by Buffer.

---

## Submission form, field by field

The submit page is auth-gated, but the form it embeds is a **public Typeform** — form ID
`WnWGODxJ`, titled *"Buffer Commit SUBMISSION FORM - Sabreen"*. The field list below is the form's
own definition, in the exact order a submitter sees it, with the form's own help text quoted.

Welcome screen: **"Submit your Buffer Commit project"** — "Submissions close November 13 at 11:59 PM
Pacific. Have your public app link, demo video link, overview, and client ID ready."

| # | Field | Type | Required | Help text / notes |
|---|---|---|---|---|
| 1 | Your email address | email | **Yes** | "Use the same email you registered with, the one tied to your Buffer account. This links your submission to your registration." Hidden and auto-filled when the user is logged in with a matching email. |
| 2 | Your full legal name | short text | **Yes** | "Needed for prize payouts." |
| 3 | Is this a team submission? | yes/no | **Yes** | Branches the form. |
| 4 | Please share full legal names of every team member. | long text | **Yes** | "Needed for prize payouts." Only shown if #3 = yes. |
| 5 | Who's your team captain (main contact)? | short text | No | Only shown if #3 = yes. |
| 6 | What is the email of your team captain? | email | No | Only shown if #3 = yes. |
| 7 | Social handles for everyone on your team, including you. | long text | **Yes** | "Social handles so that we can tag you and your team members when we share the projects. One per line. For example: [Teammate name]: [Social platform] – [Handle]". Team path only. |
| 8 | What's your main social media handle? | long text | **Yes** | "We'll use it to tag you when we share Buffer Commit projects and announce winners. Include the platform". Solo path only — hidden when #3 = yes. |
| 9 | **Project name** | short text | **Yes** | "The name of your app or integration." |
| 10 | **Public URL of your live app or integration** | website | **Yes** | "Must be publicly available and usable at the time of submission." |
| 11 | **Your Buffer API app client ID** | short text | **Yes** | "Found in your Buffer settings. We use it to verify your app is built on and connected to the Buffer API." Link goes to `publish.buffer.com/settings/api?tab=app-clients`. |
| 12 | **Demo video link** | website | **Yes** | "Two minutes or less, showing your app working end to end. Public link, any platform. **Judges aren't required to watch past two minutes.**" |
| 13 | **Project summary** | long text | **Yes** | "About 300 words. What problem it solves, who it's for, which parts of the Buffer API it uses, and what you'd build next." |
| 14 | Did you start from an existing project? | yes/no | **Yes** | Always continues to #15. |
| 15 | Describe what you built during the build window (October 28 to November 13). | long text | **Yes** | "Only work built during the window is judged." |
| 16 | Have you been building in public? | yes/no | No | "Builders who posted about their progress during Buffer Commit will be considered for the Build-in-Public Award." If no → jumps straight to the terms checkbox. |
| 17 | Link to your first build-in-public post | website | No | "Share a link to a public post about your Buffer Commit build, made during the build window". |
| 18 | Link to another build-in-public post (optional) | website | No | Same help text; "You can add up to five links across the next few questions." |
| 19 | Link to another build-in-public post (optional) | website | No | |
| 20 | Link to another build-in-public post (optional) | website | No | |
| 21 | Link to another build-in-public post (optional) | website | No | 17–21 = the maximum five links the terms allow. |
| 22 | I have read and agree to the Buffer Commit Terms and Conditions. | legal checkbox | **Yes** | "You'll need to accept them to submit." Declining routes to a dead-end screen: *"You need to accept the terms and conditions to submit."* |

Confirmation screen: **"Submission received!"** → redirect to `buffer.com/api/commit/submitted`.
Its description reads: *"Judging runs November 16 to 30. Winners are announced December 7."*

**What is not asked.** No field for repo link, tech stack, screenshots, channel list, or metrics. No
field asking which API endpoints you used beyond the 300-word summary. There is no separate
"what was built" narrative for existing projects other than #15. So the entire evidentiary surface
the judges see is: **name, URL, client ID, video, ~300 words, and (if any) the new-work description.**

The 300-word summary is therefore load-bearing: it is the only place you can name the API surfaces,
the audience, and the roadmap. The four prompts in #13 are the rubric in disguise.

### Registration form

Registration is also a Typeform — form ID `OJCe9U6a`, *"Buffer Commit REGISTRATION FORM - Sabreen"*.
Welcome screen: "The official build period starts October 28, and submissions close November 13 at
11:59 PM Pacific."

| # | Field | Type | Required | Notes |
|---|---|---|---|---|
| 1 | Email address linked to your Buffer account | email | **Yes** | "*Use the email address tied to your Buffer account.* If you don't have a Buffer account, create one here before continuing your registration. It's needed to connect your registration to your build." Auto-filled/hidden when signed in. |
| 2 | Full legal name | short text | **Yes** | |
| 3 | Discord username | short text | No | "Discord is where the Buffer team and other builders hang out during the build." |
| 4 | How did you hear about Buffer Commit? | multiple choice, single | **Yes** | Buffer's social channels / Discord / A friend or colleague / Reddit or a developer community / Other |
| 5 | I have read and agree to the Buffer Commit Terms and Conditions | legal checkbox | **Yes** | Declining routes to *"You need to accept the terms to enter"* — no registration. |
| 6 | I agree to receive emails from Buffer about Buffer Commit | multiple choice | No | Yes / No thanks. "…such as event updates, deadlines, and prize information (about once a week). We won't use your email for promotional marketing." |

Confirmation: **"You're all set!"** → `buffer.com/api/commit/registered`, "Thank you for
registering. The build window starts October 28."

**What registration commits you to:** only (a) accepting the Terms, and (b) the identity link — the
email must match a verified Buffer account, and per the terms "each individual Entrant, including each
team member, must register with the email address of their own verified Buffer account only." It does
**not** commit you to submitting, and per the terms non-submitters simply get no perks: "Entrants who
register but do not submit an eligible Submission do not receive a cap." Registration is required to
submit, is open until submissions close, and is free.

---

## Judging criteria

### Exact wording

**Main page (`/api/commit`), the judging section:**

> "Three Buffer leaders, Joel, Amanda and Joe, score every eligible build on usefulness, execution
> and craft, and creativity."

**Terms §4, the operative wording:**

> "**Judging; Build Winners.** A panel of three Buffer team members from Buffer's leadership and
> product teams will score each eligible Submission on a scale of 1 to 5 against three equally
> weighted criteria: **real usefulness** (whether the Submission solves a problem a realistic user
> would actually have, not simply a demonstration of technical skill), **technical execution and
> craft** (how well the Submission is built on the Buffer API), and **creativity and originality**
> (how novel the idea is). A Submission's build-in-public trail is not part of this score. Each
> Submission's final score is the average of the panel members' total scores. Submissions are ranked
> by final score, and up to a maximum of 16 of the highest-ranked Submissions will be selected as
> winners ("Build Winners"). A Submission must reach a minimum final score of 9 out of 15 to qualify
> as a potential Build Winner, meaning fewer than 16 Submissions may be selected. In the event that
> no Submission meets the scoring threshold, no Build Winners will be selected and no prizes will be
> issued."

**The three judges** (named on the main page):

- **Joel Gascoigne** — CEO & Co-Founder
- **Amanda Marochko** — Staff Product Manager (the PM behind the Buffer API rebuild)
- **Joe Birch** — Staff Engineer (author of the Pokémon Cards case study and other API build posts)

### Weighting, precisely

- Three criteria, **equally weighted** — one third each. No stated weighting between them.
- Each judge scores each criterion 1–5 → each judge's total is out of 15.
- Final score = **average of the three judges' totals**, also out of 15.
- **Threshold: 9 / 15.** Below that you are not a Build Winner regardless of rank.
- **Tie-break: "the Submission with the higher real usefulness score wins"**, then the panel's
  discretion. Usefulness is the only tiebreaker named — it is a first-class advantage, not just a
  third of the score.
- Build-in-public trail: explicitly **excluded** from the score ("A Submission's build-in-public
  trail is not part of this score") — it only routes you into the Build-in-Public Award.
- Team size: "Team size is not a scoring factor."
- "Buffer's decisions regarding scoring, advancement, and winner selection are final."

### What this implies

Read the parentheticals carefully — Buffer defined the criteria in a way that actively resists two
common hackathon failure modes:

1. **"real usefulness (whether the Submission solves a problem a realistic user would actually
   have, not simply a demonstration of technical skill)"** — the negated clause is the tell. A
   technically impressive demo that nobody would use scores low here. The criterion asks for a
   *named person with a real job to do*.
2. **"technical execution and craft (how well the Submission is built on the Buffer API)"** — the
   qualifier is "on the Buffer API", not "in general". Craft is measured relative to how deeply and
   correctly you use Buffer: OAuth done properly, real scheduling semantics, media handling, error
   and rate-limit handling. A polished app that touches one endpoint scores worse than a plainer app
   that uses the API the way it is meant to be used.
3. **"creativity and originality (how novel the idea is)"** — "how novel the *idea*", not the
   implementation. Novelty of concept.
4. **The 9/15 floor** is a real filter: at 3/5 per criterion per judge you clear it; you need to be
   *consistently* good on all three, not excellent on one. A 5/1/3 submission (9) barely clears; a
   4/4/4 (12) wins comfortably.
5. **Usefulness as tiebreak** means among near-equal builds, the one with the more obviously real
   user wins. This is the highest-leverage criterion to optimise.

The two category awards are judged by different teams on different axes — **design team / "most
distinctive user experience"** (Delight) and **content team / "shared their build most openly"**
(Build-in-Public). They are additive, and a Build Winner may win one or both. Build-in-Public is
the only award you can win purely through distribution effort, and it is explicitly not scored.

---

## Case study analysis

Buffer wrote all four and chose what to praise. That selection is the clearest published signal of
what the company considers a good API build.

### 1. PostIQ (+ Receipts) — Ben Campbell

*"Meet the Marketer Who Built 2 Companion Apps on Buffer's API"* — published May 26, 2026.

**What it does.** PostIQ is "a set of tools for the work that happens before you post to social —
drafting, splitting threads across platforms, planning, saving hooks, and CTAs you want to reuse."
Features: Thread Splitter (write once for LinkedIn, reformat for Threads and X — "gets the formatting
right about 95% of the time"), Content Calendar (scheduled posts, reminders, reminders → drafts),
Snippets (a reusable library of hooks and CTAs), Trending (inspiration from Reddit/Hacker News), and
Approvals (no-login review link, comments, digital receipt on sign-off). Receipts was spun out of
Approvals as a standalone product.

**Problem, for whom.** The mess *before* publishing: drafting, reformatting per platform, planning,
and chasing brand approvals over email/DMs. Users: existing Buffer users and marketers; Receipts
targets creators and small teams earlier in the workflow.

**Buffer API surfaces.** OAuth ("I want to be one of the first that has OAuth integrated"), creating
posts, scheduling posts, creating threads. That's it — four surfaces.

**What Buffer chose to praise.**
- The **"ecosystem of apps powered by Buffer"** framing, and Ben's own line: *"I want to be one of
  the first that has OAuth integrated and can say 'powered by Buffer.'"*
- **Discovering that the core was already there**: *"a lot of the core stuff that I needed is there:
  creating posts, scheduling posts, even creating threads."*
- **Complement, not clone** — the money quote: *"Using the API didn't make me want to recreate
  Buffer. It made me want to build tools that complement it for specific workflows. I think there's
  a lot of room for a healthy ecosystem of companion products."*
- **Built for himself first**, then opened up: "He built PostIQ for himself (at first)… Then Buffer
  opened its API, and he realized he could wire PostIQ into Buffer directly and let other people use
  it too."
- **Latency as a delight moment**: "I'll schedule something and Buffer will say 'you scheduled this
  one second ago' — which is awesome."
- **He built a feature Buffer had only roadmapped**: "'Content Calendar' came after he saw the same
  feature requested on Buffer's public roadmap and figured he'd just build it himself." (Buffer is
  explicitly happy to be beaten to its own roadmap by a builder.)
- **One API, two products**: the approvals workflow became a second standalone product.

### 2. Hiding Elephant — Daniel Futerman

*"Why Hiding Elephant Added Social Publishing Without Building It From Scratch"* — published
July 2, 2026.

**What it does.** Hiding Elephant is "an AI design workspace built by designers, for designers" —
AI image/video generation plus pro editing, vector tools, automation, live collaboration, shared
assets, and a brand-intelligence layer. The Buffer integration lets a user generate on-brand images
and video, reframe for aspect ratios, get platform-specific captions written by the brand layer
("shorter for X, longer for LinkedIn"), and publish "to the Buffer queue or save it as drafts for
review" in one click.

**Problem, for whom.** The gap between finishing a design and it being live: "Download the file,
open your scheduler, upload it again, write a caption, adjust it for each platform, then post. That
stretch between finishing a design and going live is where a lot of creative momentum gets lost."
Users: designers, agencies, e-commerce brands, social teams — "A design agency managing five brands."

**Buffer API surfaces.** Publish to connected social accounts, publish to the queue, save as drafts,
media upload, channel listing.

**What Buffer chose to praise.**
- **Speed of integration**: "The core integration took less than a week to build." Most remaining
  time went to "testing, QA, and polishing the experience before launch."
- **Docs quality**: *"Buffer's API and documentation are clear, so getting everything up and running
  was straightforward."*
- **Edge cases as the real work**: "Every platform has its own character limits, supported media
  types, and publishing rules, so the team built those validations into their workflow." Buffer
  respects a build that absorbs platform rules rather than dumping them on the user.
- **The abstraction argument, stated fully** — the central commercial case for the API: *"With
  Buffer, one integration gives our users access to all their connected social accounts. Going
  directly to each platform would've meant maintaining separate OAuth flows, rate limits, media
  specifications, and platform-specific APIs. Buffer abstracts all of that behind a single
  integration, allowing us to focus on what makes Hiding Elephant unique."*
- **Consistency over time saved**: "Time saved is the easy one to point to. The bigger one, for
  Daniel, is consistency."
- **The roadmap points back at Buffer's own data**: next steps are "syncing with past Buffer posts,
  tapping into hashtag and performance data, and feeding those insights back into future captions…
  closing the loop between creative production and performance."

### 3. WriteStack — Orel Zilberman

*"How WriteStack's Founder Built Cross-Platform Scheduling for Substack Creators Using Buffer's
API"* — published May 26, 2026.

**What it does.** A "single creator operating system" for Substack: scheduling Notes, surfacing
analytics, planning a content pipeline. The Buffer integration: when you write a Note in WriteStack,
one click sends it to your Substack queue **and** automatically schedules it on Buffer for the other
platforms you selected. "WriteStack handles the Substack side… and Buffer handles distribution to
everything else."

**Problem, for whom.** Substack creators who can't keep Notes consistent and can't get them
anywhere else. Origin detail: "it started as an AI article outline generator. But after DM'ing early
users for feedback, he learned that staying consistent with notes was the real pain point. So he
pivoted the whole product around that."

**Buffer API surfaces.** OAuth connect, channel/platform selection, scheduled post creation.

**What Buffer chose to praise.**
- **Existing users asked for it**: "they were also posting through Buffer, and they wanted WriteStack
  to meet them there." Demand pulled the integration, not the other way round.
- **Relationship and support**: *"When I started getting into Buffer, I fell in love with the
  experience and the support. Really, one of a kind."*
- **Strategic complementarity**: "Even if Substack eventually ships its own scheduler, WriteStack
  still does what Substack won't: get a creator's Notes onto LinkedIn, X, and everywhere else."
- **Traction as credibility**: "over 360 paying customers and roughly $9,300 in monthly recurring
  revenue, mostly through organic Substack discovery, Google traffic, and via his own
  building-in-public content." Buffer frames a *business*, not a demo, as the ideal outcome.
- **Division of labour**: "Buffer handles the where, WriteStack handles the what and when."
- **Solo-founder leverage**: "With Buffer as the distribution layer, Orel doesn't need to build
  individual integrations for every social network."
- **Non-disruptive integration**: "built as an add-on inside WriteStack, designed to slot in without
  disrupting the core workflow."

### 4. Pokémon Cards App — Joe Birch (Buffer's own Senior Engineer)

*"I Had 1,000+ Pokémon Cards to Sell — So I Built an App That Lists Them in My Store and Promotes
Them via Buffer"* — published June 15, 2026. Note the author is one of the three judges.

**What it does.** A Mac app that runs the whole resale pipeline: drag in a zip of card photos → the
app pairs front/back images → Claude vision extracts structured fields (name, set, number, rarity,
edition, language, holo, condition) → listing is created via WooCommerce API (originally eBay) →
the app builds a social post (card name, set, condition, photos, listing link) → queues it through
the Buffer API across selected channels. Single-card manual mode kept for high-value cards. Results:
1,310 products, a Buffer queue "sitting at over 1,000 posts", $15–20 total AI cost.

**Problem, for whom.** His own: 1,000+ duplicate cards each needing a listing *and* promotion.
"A listing nobody sees doesn't sell, especially with collectibles, where most demand comes from feeds
and fan accounts rather than the marketplace itself." And: "social was the first thing I'd skip when
it got tedious."

**Buffer API surfaces.** Create/queue post across channels, media attach, scheduling — and notably
he lets Buffer decide send time: "Buffer drops the posts when my audience is actually online… rather
than at 11 pm on a Sunday when I happened to finish photographing a stack."

**What Buffer chose to praise (his own four takeaways, published under Buffer's name).**
1. **Structured output from vision models** — "asking for structured output… rather than a short
   description. Structured output is what lets the next step in the pipeline consume it."
2. **Connect to the marketplace API** — the unglamorous integration work.
3. **"Close the loop with the Buffer API."** — *"Once the marketplace listing is live, use the
   listing URL to automatically generate a social post with an image, a short caption, and the link.
   Then queue it through Buffer across whichever channels are right for what you sell. This is the
   step that's easiest to skip when you're building, and it's the one that turns a listing into a
   sale."*
4. **"Keep a manual override."** — "Full automation is the right default for the bulk of items, but
   add in a single-item review mode for the cases that warrant it."

And the thesis line: **"Listing a product and promoting it should be the same action rather than two
separate workflows."**

### Synthesis — the pattern all four share

1. **Every one is a companion that *ends in* Buffer.** None replaces publishing; all push finished
   content into Buffer's queue or drafts. Buffer's own words: "an ecosystem of apps powered by
   Buffer", "companion products", "complement it", "the distribution layer". A build that competes
   with Buffer's core composer is off-pattern; a build that feeds it is on-pattern.
2. **Every one begins with a workflow the builder personally ran.** Ben's own pre-publish process;
   Daniel's studio work; Orel's users' pain; Joe's own card pile. Usefulness is not asserted — it is
   *autobiographical*. This is exactly the "problem a realistic user would actually have" the
   rubric asks about, and the cheapest way to prove it is that the team is the user.
3. **All four use a narrow, boring slice of the API.** OAuth + create/schedule post + media +
   channel list. No exotic endpoints. What distinguishes them is not API depth-by-count but
   *correct* use: real scheduling, platform character limits, drafts vs queue, media handling.
4. **All four sell "one integration instead of N".** The recurring value claim is maintenance
   offload — separate OAuth flows, rate limits, media specs — not raw API access. Even the internal
   build frames Buffer as the thing that handles *when* and *where*.
5. **All four remove steps or copy-paste from an existing workflow** rather than adding a new
   destination. The praise is always about the seam: "the same action rather than two separate
   workflows", "one continuous flow", "one action covers both", "slot in without disrupting the core
   workflow".
6. **All four end with a "what's next" that loops back into Buffer's data** — performance metrics,
   hashtag data, past posts feeding future captions. Buffer visibly likes roadmaps that make the API
   stickier.
7. **Two of the four are framed as businesses** (WriteStack's $9.3k MRR; PostIQ's second product),
   and one as a personal operation at real scale (1,310 listings). Buffer's stated hope in the launch
   post is "tools that earn their builders something on the side within a few months and, over time,
   grow into businesses in their own right."

---

## Demand evidence from the ideas board

`suggestions.buffer.com` is Buffer's public feedback board. It is a signed-out-readable SPA; voting
and commenting require Buffer sign-in.

### How the board is structured

- **Top-level nav:** *Suggestion Boards* (dropdown), *Roadmap* (`/roadmap`), *What's New*
  (`/changelog`).
- **Boards:**
  - `Buffer: All Posts` (`/`) — everything, "Have an idea to improve Buffer? We'd love to hear it!"
  - `Feature Suggestions` (`/b/feature-suggestions`) — "Share your requests for new features."
  - `New Channel and Integration Requests` (`/b/channel-requests`)
  - `Buffer API` (`/b/buffer-api`) — the developer-facing board
- **Sorting:** `Recent` and `Popular` (Popular maps to `?sort=top`). **Filters** panel exposes Sort
  and Boards. A search box ("Search for posts…") searches across all posts.
- **Pagination:** 15 posts per page.
- **Status vocabulary observed:** `New`, `Exploring`, `Planned`, `In Progress`, `Beta`, `Released`,
  `Shipped`, `Someday`, `Closed`, `Pending`, and the wonderfully blunt `Blocked by API limitation`.
  A post's detail page shows a status track (In Review → Planned → In Progress → Shipped) and, where
  relevant, an "N Merged posts" count — duplicates are merged into one canonical request, so a single
  vote count aggregates several asks.
- Posts display: vote count, title, one-line description, status, board, date, comment count.

### Top 10 by votes, all boards (`?sort=top`)

| # | Request | Votes | Status | Board |
|---|---|---|---|---|
| 1 | reddit | 3.1K | Exploring | New Channel and Integration Requests |
| 2 | telegram | 1.5K | New | New Channel and Integration Requests |
| 3 | Discord | 1.4K | New | New Channel and Integration Requests |
| 4 | tumblr | 1.3K | New | New Channel and Integration Requests |
| 5 | Snapchat | 982 | New | New Channel and Integration Requests |
| 6 | WhatsApp Channels | 818 | Blocked by API limitation | New Channel and Integration Requests |
| 7 | Customize thumbnails for video posts (including Reels) | 724 | Planned | Feature Suggestions |
| 8 | Patreon | 666 | New | New Channel and Integration Requests |
| 9 | Publish to a Wordpress site or blog | 630 | New | New Channel and Integration Requests |
| 10 | Substack Articles | 550 | Blocked by API limitation | New Channel and Integration Requests |

Next five, for shape: Publish to Medium (494, New), Publish to a WhatsApp group (476, Blocked by API
limitation), Ko-fi (473, New), Recurring Posts (430, Beta), Publish to Facebook personal profile
(421, Blocked by API limitation).

**Read this honestly:** the top of the board is dominated by *new channel requests*, and Buffer
cannot satisfy them from a third-party app — they need Buffer to add the channel itself. Six of the
top ten are channels, and the ones marked "Blocked by API limitation" are blocked for everyone,
including builders. A third-party build cannot add Reddit or Snapchat as a Buffer channel.

### API / developer-experience requests (`/b/buffer-api`, all 15 posts)

| Request | Votes | Status |
|---|---|---|
| Image assets for API | 25 | Exploring |
| Community API | 22 | Exploring |
| can you create a claude code skill? | 20 | Exploring |
| Copy media to Buffer storage after post creation | 18 | Exploring |
| Binary file upload (FILE_UPLOAD) support for TikTok in MCP API | 12 | Exploring |
| Query "Ideas" | 11 | Beta |
| Support video media in createIdea (Public API) | 11 | Exploring |
| Add Instagram trial reels option to API | 6 | New |
| Need more analytics capabilities inside of MCP | 6 | Exploring |
| Copilot | 5 | New |
| API permissions / scopes | 4 | Exploring |
| Expose channel groups in Zapier | 4 | Exploring |
| Google Gemini API/MCP Integration | 3 | New |
| Link Shortening | 3 | Exploring |
| Upload Trial Reels | 2 | New |

Two things stand out. First, the vote counts are an order of magnitude smaller than the channel
requests — the developer audience is small and vocal, not large. Second, **the asks are concrete
gaps, not wishes**: image hosting for API-created posts ("it's a real blocker that any image to
attach through the API must already be hosted online somewhere"), durable media (source URLs can
break scheduled posts), an `Ideas` query entry point, scoped keys for automation, analytics data
out of MCP. Each is a precise, buildable complaint from someone who already writes code against the
API.

### Scheduling, analytics, and cross-posting requests

**Scheduling / calendar (`Feature Suggestions`, by votes):**

| Request | Votes | Status |
|---|---|---|
| Customize thumbnails for video posts (including Reels) | 724 | Planned |
| Recurring Posts | 430 | Beta |
| Publish instagram Post with multiple videos | 341 | Someday |
| Automatically resize and crop large images & videos per network | 296 | In Progress |
| Plan/Schedule Ideas on the Calendar | 276 | In Progress |
| Notes or blocks on the calendar | 265 | Planned |
| Account-wide post text search | 185 | Planned |
| Distinct workspaces for clients and brands | 185 | Planned |
| Schedule long Youtube video | 136 | Someday |
| Schedule a LinkedIn Poll post | 126 | New |
| Schedule Retweets/Reposts | 124 | Exploring |
| Media / asset library | 119 | Planned |

From search, additionally: **Schedule first comment on Facebook Post** (165), **Schedule and Publish
via API** (127, **Released**), **Schedule LinkedIn PDF Carousel Posts** (121), **Schedule longer
Tweets (X premium)** (95), **Schedule Twitter Thread with API** (12).

**Analytics:**

| Request | Votes | Status |
|---|---|---|
| Aggregated post analytics across all channels | 400 | Released |
| LinkedIn Personal Profile post analytics | 79 | Released |
| TikTok Analytics | 39 | Released |
| Post Analytics for Pinterest | 12 | Shipped |
| Mastodon sent post analytics | 11 | Released |
| Competitive Analytics Comparison | 11 | New |
| Analytics on Insta's Shop Grid | 9 | New |
| Create Post from Analytics Tab Feature (for reposting top old posts) | 8 | Released |
| Channel groupings for analytics | 7 | Released |
| Customizable Comparison Periods for Analytics | 6 | New |
| Real-time Analytics updates | 5 | Pending |

**Cross-posting / threading:** Mastodon Threads support (44), Allow for quick cropping for common
aspect ratios (47), Ability to start a thread when cross-posting (7), Allow user to edit a post on
one channel and mirror that post to other channels they have (2), Automatic Sequential Threading for
Mastodon to Support 5+ Images (1).

### The single most interesting data point

**"Schedule and Publish via API" — 127 votes, 4 merged posts, open for "over 3 years", now
Released.** Its body:

> "It would be great if Buffer had an API that enabled posts to be submitted/scheduled/published to
> configured social media sites programmatically, so that we could integrate Buffer functionality
> with other systems. Just the same features that already exist, but controlled through an API."

The status history on that thread is the whole contest in miniature: *In Review → Beta → Released*,
with the admin note "This is now available to all Buffer users." The single most-upvoted
developer-facing request on Buffer's board for three years was **the API itself**. Buffer Commit
exists to reward the next layer of the same request: the apps that make the API useful.

Also notable: "Content Calendar" — the feature Ben built inside PostIQ — was itself a roadmap
request. Buffer's own case study celebrates a builder shipping a requested feature ahead of Buffer.

---

## What this implies for a winning build

**Everything in this section is inference, not quoted fact.** It follows from the rubric wording,
Buffer's own case-study selection, and the board's vote distribution — but Buffer has not said any
of it, and a team should treat it as a hypothesis to test against the Discord and the Oct 27 Q&A.

**1. The build must be a companion that terminates in Buffer.** All four case studies, the handbook
("a bridge between Buffer and a tool people already rely on", "a capability Buffer doesn't have yet"),
and Buffer's own ecosystem language point the same way. A thing that drafts, plans, approves,
reformats, or enriches content and then hands it to Buffer's queue is on-pattern. A thing that
publishes to social *without* Buffer is off-pattern and cannot satisfy the OAuth requirement
meaningfully. A thing that clones Buffer's composer is the worst of both.

**2. Usefulness should be proven by the team being the user.** The criterion is literally "a
problem a realistic user would actually have", the negated half is "not simply a demonstration of
technical skill", and the tiebreak is usefulness alone. The cheapest, most credible proof is the
case-study pattern: the team ran this workflow by hand, painfully, before building. In the 300-word
summary, name the person and the job, not the technology.

**3. Craft means correct API usage, not a big API surface.** "how well the Submission is built on
the Buffer API". The graded surface is small and knowable: OAuth flow done properly, real scheduling
(not immediate posting), drafts vs queue, media handling, platform character limits, channel
selection, rate limits and error handling. Hiding Elephant's praise was for absorbing per-platform
rules; Pokémon's was for using Buffer's own send-time intelligence. Depth here beats breadth.

**4. Novelty is about the idea, so the idea needs a one-line "oh".** "how novel the idea is."
PostIQ = the work before posting. Hiding Elephant = design → live in one click. WriteStack = Notes
everywhere. Pokémon = listing and promotion are one action. Each is sayable in a sentence and each
names a seam nobody had claimed.

**5. The highest-demand *buildable* territory is scheduling/planning depth, not new channels.** The
board's top votes are channels Buffer must build itself — trap. But immediately below: Recurring
Posts (430, Beta), Plan/Schedule Ideas on the Calendar (276, In Progress), Notes or blocks on the
calendar (265, Planned), Schedule first comment (165), per-network resize/crop (296, In Progress),
media/asset library (119, Planned), aggregated analytics (400, Released), plus the API board's
concrete gaps (image hosting, durable media, scoped keys, Ideas queries). A build that satisfies one
named, high-vote request gets a usefulness argument for free — and Buffer has already demonstrated it
celebrates exactly that (PostIQ's Content Calendar).

**6. Two constraints prune the tempting ideas.** Anything requiring a new *channel* is impossible
from outside. Anything requiring API features that don't exist (image hosting, file upload, Ideas
query) is a build that fails at runtime — though note these are also the board's most concrete
complaints, so a build that *works around* them elegantly (e.g. hosting media yourself and keeping
URLs stable) demonstrates craft precisely where Buffer's own API is thin.

**7. The submission artefact matters as much as the build, and it is small.** Name, URL, client ID,
a ≤2-minute video, and ~300 words. Judges "aren't required to watch past two minutes" — so the
first 120 seconds must show OAuth connecting, a real post being created, and it landing in Buffer.
The summary's four prompts are the rubric: problem, audience, API surface used, next steps. Answer
them in that order.

**8. The Delight and Build-in-Public awards are cheap expected value.** Delight is judged by the
design team on "most distinctive user experience" — a distinct, deliberate UI is a separate
scorecard from API craft. Build-in-Public is judged by the content team on "effort and thought shown
in documenting their participation", needs no code, is explicitly excluded from the main score, and
allows up to five links. A team posting progress from day one is playing a second, uncorrelated
game for swag and a second line on the winners' page.

**9. One operational note.** Register now (it is free, requires only a Buffer account, and gates
submission), and register every team member with their own verified Buffer account, since mismatched
emails can invalidate entries. If the team has pre-existing code, plan to draw a hard line at
Oct 28 and be able to describe the delta in field #15 — because only that delta is scored.

---

## Gaps

Stated plainly, so nobody builds on a guess:

1. **The submit and register pages are auth-gated.** Requesting them signed-out redirects to
   `auth.buffer.com`. I recovered the exact field lists from the **public Typeform definitions**
   embedded in those pages (`WnWGODxJ` for submission, `OJCe9U6a` for registration) — these are the
   real forms, with their real titles, help text, required flags and branching logic. But I could not
   see the pages *as a logged-in submitter*, so I cannot confirm whether the page adds copy around
   the embed, whether any field is pre-filled and locked, or whether the live form differs from the
   published definition. It is worth one look after registering.
2. **Vote counts are as displayed and rounded** ("3.1K"). Exact integers require sign-in. Counts are
   a snapshot as of this research, not a fixed ranking.
3. **The board is paginated 15-at-a-time and I did not enumerate it exhaustively.** I captured the
   full `Buffer API` board (15/15), the top 15 of `Feature Suggestions` by votes, the top 15 of All
   Posts by votes, and targeted searches for "analytics", "schedule", "cross-post", "queue". Requests
   that rank below those cut-offs, or that use different vocabulary, are missing. A definitive
   demand ranking would need the board's API, which is not public.
4. **Date discrepancy, unresolved.** Terms §2 says "Judging will occur following the close of the
   Submission Window, from approximately **November 16 through November 20, 2026**." The submission
   form's confirmation screen says "Judging runs **November 16 to 30**." The main page says judging
   begins Nov 16 and winners are announced Dec 7. I could not resolve which is authoritative; the
   practical answer is the conservative one — **stay live through at least Nov 30.**
5. **Not read at all:** the Buffer Commit Discord (invite-only; described as the home base with a
   support forum and office hours), the Oct 27 live Q&A, and the Tuesday/Thursday office hours. Those
   are where judging questions actually get answered, and they are open to registered entrants only.
6. **The project gallery does not exist yet** — it opens Dec 7. No historical winners exist, so there
   is no empirical record of what has won before. This is year one.
7. **The case studies are marketing, written after the fact.** They are the best available signal of
   what Buffer values, and they were written by Buffer about builds Buffer chose — but they are not
   the rubric, and the rubric's own weighting (equal thirds) is what actually scores. Where the two
   diverge, the terms win.
8. **`suggestions.buffer.com` renders client-side;** direct `web_fetch` of the root and of individual
   post pages failed. All board data here was read from a real browser session, signed out.

---

### Appendix — the API surfaces that exist (so plans match reality)

From `developers.buffer.com`, the documented surface is: **Account, Organizations, Channels, Tags,
Posts, Ideas**, plus "Other". Guides cover Authentication, Building Apps, Posts & Scheduling, Ideas,
Content Items (experimental), Notes (experimental), Team Members (experimental), Hosting Media, Tags
(experimental), **Post Metrics**, Character Limits, Error Handling, Rate Limits, Pagination, and
Efficient API Usage. There is a GraphQL schema with an interactive Explorer, a REST migration guide,
a CLI, an MCP server, and a published changelog and roadmap.

Implication: creating and scheduling posts, reading posts, listing channels/organizations, reading
post metrics, and reading/writing ideas are all supported today. Per-platform rules (character
limits) are documented, which means a build is expected to respect them. Experimental surfaces
(Content Items, Notes, Team Members, Tags) exist but are marked experimental — a build leaning on
them carries risk during a three-week window.
