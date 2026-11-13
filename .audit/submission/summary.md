# Greenroom — submission summary (~300 words)

**The problem.** A freelancer running social for four or five clients has to keep
every calendar full, in each client's voice, and get each post approved. Generic AI
makes that worse: it writes posts that could belong to anyone, ignores what the
account has actually been saying, and does not know which days the channel posts on.
So the freelancer still writes everything by hand and uses AI as a thesaurus.

**Who it is for.** Freelancers and small agencies managing social for client
accounts — and solo creators who want a week planned without writing it from zero.

**What it does.** Greenroom reads the account's real Buffer history and posting
schedule, then writes a description of the account: what it is, who it is for, what
it is about, what it never does. That brief goes into every draft, so a travel agency
gets posts about pacing a trip and a finance creator gets posts about a pension
question — not the same motivational filler.

It plans a week into the real posting schedule, one post per slot, rotating the
account's subjects so six posts cannot say one thing six times. Each post is
previewed on that platform's own chrome, at that channel's limit, in that channel's
timezone. One post can be adapted across channels. Sending to review creates a real
draft in Buffer, so nothing publishes without a human.

The client gets a link to the shared calendar, not a single post. They open any post,
leave a note, and approve. The note reaches the owner in their week view and in
Buffer as a mention.

**Buffer API.** Channels and posting schedules (with timezone), post creation with
scheduling and X threads via `metadata.twitter.thread`, draft content items, and
notes with mention annotations.

**What is next.** Completing OAuth for a live account, syncing published history back
into the calendar, and using engagement to suggest the pillar mix instead of only
inferring it.
