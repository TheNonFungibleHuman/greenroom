# Project summary

**The problem.** Getting a client to approve the work is the part that breaks. A freelancer writes
six posts, then sends them out for sign-off across email, a group chat, a voice note and a call.
Nobody is sure which version is current. By the time the client replies, the slot has passed and the
week is half written.

**Who it is for.** Freelancers, social media managers and small studios running content for client
accounts, and solo creators planning their own.

**What it does.** Greenroom gives the freelancer and the client one shared content calendar. The
freelancer plans a week into the account's real Buffer posting schedule, which Greenroom reads along
with the account's post history. They can write the posts themselves, or ask for a first draft,
which is written from that history and a short description of what the account is for and how it
sounds. Every post is checked against its channel's character limit and timezone before it goes
anywhere. Then they share one link. The client opens the calendar, leaves a note on any post, and
approves it. That note appears in the freelancer's week and as a note in Buffer. Nothing is scheduled
until the client approves. The calendar, the notes and the approval work the same with or without the
AI, so the AI decides only who writes the first draft.

**Parts of the Buffer API.** Channels and their posting schedules, including timezone. Content item
drafts, and promotion of a draft into a scheduled post. Collaboration notes, so a client's comment
lands in Buffer and not only in our own database. Threads through `metadata.twitter.thread`, and
organization members for attribution.

**What I would build next.** A live two-way sync of published history, so the calendar shows what
actually went out and not only what was planned, and reading engagement back so the next week's mix
is suggested by what worked rather than inferred from what was written.
