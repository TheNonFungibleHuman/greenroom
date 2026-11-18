import type { TourStep } from '@/components/Tour'

/**
 * The tours.
 *
 * Copy lives here rather than in the components so it can be read and edited as writing.
 * Every line says what a thing is or what happens when you use it — never "click here",
 * because nothing is clickable while the tour is open.
 */
const weekPersonal: TourStep[] = [
  {
    id: 'welcome',
    target: null,
    title: 'Your week',
    body: 'Six posts, written in your voice, at the times you actually post. Nothing goes out until you say so.',
  },
  {
    id: 'plan',
    target: '[data-tour="plan"]',
    title: 'Start from your own material',
    body: 'It reads your last posts and writes a draft into each open slot. You get a first version — you never start from blank.',
  },
  {
    id: 'write',
    // The button that adds a post is the small + beside a day; the header's "Write one"
    // only exists once the week already has drafts, so it is the fallback.
    target: '[data-tour="add"]',
    fallbacks: ['[data-tour="write-header"]', 'text:Write one'],
    title: 'Or write it yourself',
    body: 'That + opens an empty post on that day, with the preview already on the screen.',
  },
  {
    id: 'row',
    target: '[data-tour="row"]',
    title: 'Open one to work on it',
    body: 'The preview shows how it will look on the platform, and the checks tell you what still needs doing before it can go.',
  },
  {
    id: 'schedule',
    target: 'text:Schedule the week',
    title: 'Schedule the week',
    body: 'Sends everything that is still waiting to Buffer in one go, and tells you when it is done. Nothing else to do after that.',
  },
  {
    id: 'calendar',
    target: '[data-tour="nav-calendar"]',
    title: 'Calendar',
    body: 'Everything scheduled, on one month. This is where you check what is coming before it goes.',
  },
  {
    id: 'pillars',
    target: '[data-tour="nav-pillars"]',
    title: 'Pillars',
    body: 'The jobs your posts do. Set them and the week stops saying one idea six different ways.',
  },
  {
    id: 'done',
    target: null,
    title: "That's the loop",
    body: 'Plan, adjust, schedule. To see it work, close this and click Plan with AI — it writes a draft into each open slot. Nothing publishes until you do.',
  },
]

const weekClient: TourStep[] = [
  {
    id: 'welcome',
    target: null,
    title: 'A client account',
    body: 'You write. Your client approves. Buffer publishes.',
  },
  {
    id: 'plan',
    target: '[data-tour="plan"]',
    title: 'In the voice of the account you manage',
    body: 'It reads that account’s posts, not yours, and writes a draft into each open slot.',
  },
  {
    id: 'write',
    target: '[data-tour="add"]',
    fallbacks: ['[data-tour="write-header"]', 'text:Write one'],
    title: 'Or write it yourself',
    body: 'That + opens an empty post on that day, with the same live preview.',
  },
  {
    id: 'row',
    target: '[data-tour="row"]',
    title: 'Open one to check it',
    body: 'The real preview, the channel’s own limit, and what it still needs before it can go.',
  },
  {
    id: 'share',
    target: 'text:Share with client',
    title: 'One link, for life',
    body: 'It does not expire, and it updates as you send more posts. Your client opens it in a browser — no Buffer account, no login.',
  },
  {
    id: 'sections',
    target: '[data-tour="sections"]',
    title: 'Two lists below your week',
    body: 'In review means it is a Buffer draft waiting on them. Cleared means they approved it and it is scheduled. Anything in review can still be deleted.',
  },
  {
    id: 'bell',
    target: '[data-tour="bell"]',
    title: 'Their notes land here',
    body: 'The number is unread. Opening one takes you to the post it is about, with the note in view.',
  },
  {
    id: 'account',
    target: '[data-tour="nav-account"]',
    title: 'Your name and your alerts',
    body: 'Account holds the name your client sees, and a Slack or Telegram webhook so a note reaches your phone.',
  },
  {
    id: 'done',
    target: null,
    title: 'The loop',
    body: 'You plan. They approve. Buffer publishes. To see it work, close this and click Plan with AI — it writes a draft into each open slot, and you can change anything before your client sees it.',
  },
]

const postClient: TourStep[] = [
  {
    id: 'preview',
    target: 'text:Live preview',
    title: 'How it will look',
    body: 'Real platform chrome and the real character limit. Not an approximation of it.',
  },
  {
    id: 'checks',
    target: 'text:Fits',
    title: 'Four checks',
    body: 'Fits the channel, has a visual, not already queued, under the daily limit. All four green and it can go.',
  },
  {
    id: 'media',
    target: 'text:This post needs a visual',
    title: 'Image or video',
    body: 'Buffer fetches it from the link when the post publishes, so it has to be reachable. That is what the visual check is verifying.',
  },
  {
    id: 'adapt',
    target: 'text:Adapt this post',
    title: 'One idea, every channel',
    body: 'Writes the same post for your other channels, each in its own shape. You can add any version to the week.',
  },
  {
    id: 'send',
    target: 'text:Send to review',
    title: 'Send to review',
    body: 'It becomes a Buffer draft and moves to In review. Nothing can publish from there.',
  },
]

const postPersonal: TourStep[] = [
  postClient[0],
  postClient[1],
  postClient[2],
  postClient[3],
  {
    id: 'send',
    target: 'text:Schedule it',
    title: 'Schedule it',
    body: 'It goes into your Buffer schedule at that time — nothing else to do.',
  },
]

export const POST_TOUR_KEY = 'gr-tour-v1-post'

export function postTour(accountType: 'personal' | 'client'): TourStep[] {
  return accountType === 'client' ? postClient : postPersonal
}

export function weekTour(accountType: 'personal' | 'client'): TourStep[] {
  return accountType === 'client' ? weekClient : weekPersonal
}

export function weekTourKey(accountType: 'personal' | 'client') {
  return `gr-tour-v1-${accountType}`
}

/**
 * The client's own tour.
 *
 * A different person, a different job: they are not planning, they are reviewing. It runs
 * on the shared link, once, and the button at the top brings it back — the link is the
 * only surface they ever see, so a skip must not be final.
 */
export const CLIENT_TOUR_KEY = 'gr-tour-v1-link'

export const clientLinkTour: TourStep[] = [
  {
    id: 'welcome',
    target: null,
    title: 'Their calendar',
    body: 'Every post here is one they sent you to look at. Nothing publishes until you approve it.',
  },
  {
    id: 'post',
    target: '[data-tour="client-post"]',
    title: 'One post at a time',
    body: 'Open one to read it exactly as it will appear, and to leave a note on that post.',
  },
  {
    id: 'note',
    target: 'textarea',
    title: 'Leave a note',
    body: 'It stays with the post, so the discussion lives next to the work. They get an alert when you send it.',
  },
  {
    id: 'approve',
    target: 'text:Approve',
    title: 'Approve it',
    body: 'Approving puts that post into their posting schedule. Each one is approved separately.',
  },
  {
    id: 'done',
    target: null,
    title: "That's it",
    body: 'A note without an approval is fine — it just tells them what to change. Take this tour again from the button at the top.',
  },
]
