import type { TourStep } from '@/components/Tour'

/**
 * The tours.
 *
 * Copy lives here rather than in the components so it can be read and edited as writing.
 * Every step names what a surface does and targets the pinned `data-tour` anchors across
 * `/week` and `/r/[token]`.
 */
const weekPersonal: TourStep[] = [
  {
    id: 'welcome',
    target: null,
    title: 'Your week',
    body: 'Every post for the week, in your voice, at the times your channels post. Nothing goes out until you schedule it.',
  },
  {
    id: 'week-strip',
    target: '[data-tour="week-strip"]',
    title: 'Seven-day cue strip',
    body: 'Jump between days at a glance. Amber marks slots still waiting; mint marks posts already queued.',
  },
  {
    id: 'running-order',
    target: '[data-tour="running-order"]',
    fallbacks: ['[data-tour="row"]'],
    title: 'The running order',
    body: 'Every draft, open slot, and queued post sits in one chronological spine. Select any row to work on it.',
  },
  {
    id: 'plan',
    target: '[data-tour="stage-mode"]',
    fallbacks: ['[data-tour="right-stage"]', '[data-tour="plan"]'],
    title: 'Post or Assistant',
    body: 'Switch the stage between the selected post and the AI assistant. It reads your past posts so you never start from blank.',
  },
  {
    id: 'right-stage',
    target: '[data-tour="right-stage"]',
    fallbacks: ['#agent-panel'],
    title: 'The live stage',
    body: 'Edit copy, check the live channel preview, or ask the assistant to reshape the week without leaving this screen.',
  },
  {
    id: 'preflight',
    target: '[data-tour="preflight"]',
    fallbacks: ['text:Fits'],
    title: 'Preflight checks',
    body: 'Four checks — channel limit, visual, duplicate guard, and daily cap — plus a character ruler before anything enters Buffer.',
  },
  {
    id: 'primary-action',
    target: '[data-tour="primary-action"]',
    fallbacks: ['text:Schedule the week'],
    title: 'Schedule the week',
    body: 'Sends every ready draft into your Buffer schedule in one go. Nothing publishes until you say so.',
  },
  {
    id: 'rail',
    target: '[data-tour="rail"]',
    fallbacks: ['aside.gr-rail', '[data-tour="nav-calendar"]'],
    title: 'Workspace rail',
    body: 'Move between Week, Calendar, and Settings, switch palettes, or start a new post from the left dock.',
  },
  {
    id: 'done',
    target: null,
    title: "That's the loop",
    body: 'Draft, verify preflight, schedule. Close this tour and start from an open slot or ask the assistant to plan the week.',
  },
]

const weekClient: TourStep[] = [
  {
    id: 'welcome',
    target: null,
    title: 'A client account',
    body: 'You write and check. Your client approves on their own link. Buffer schedules what they clear.',
  },
  {
    id: 'week-strip',
    target: '[data-tour="week-strip"]',
    title: 'Seven-day cue strip',
    body: 'Scan the week day by day. Amber marks posts waiting on review; mint marks posts your client approved.',
  },
  {
    id: 'running-order',
    target: '[data-tour="running-order"]',
    fallbacks: ['[data-tour="row"]'],
    title: 'The running order',
    body: 'Drafts, items in review, and cleared posts stay organized in order. Pick any row to inspect it on the stage.',
  },
  {
    id: 'plan',
    target: '[data-tour="stage-mode"]',
    fallbacks: ['[data-tour="right-stage"]', '[data-tour="plan"]'],
    title: 'Post or Assistant',
    body: 'Toggle between the Post inspector and the AI Assistant. It drafts in your client’s voice from their channel history, never yours.',
  },
  {
    id: 'right-stage',
    target: '[data-tour="right-stage"]',
    fallbacks: ['#agent-panel'],
    title: 'The live stage',
    body: 'Check the real channel preview, refine copy, or ask the assistant to rewrite before your client sees it.',
  },
  {
    id: 'preflight',
    target: '[data-tour="preflight"]',
    fallbacks: ['text:Fits'],
    title: 'Preflight checks',
    body: 'Verify character limits, media reachability, duplicates, and daily slot caps before sending a post to review.',
  },
  {
    id: 'primary-action',
    target: '[data-tour="primary-action"]',
    fallbacks: ['[data-tour="share"]', 'text:Share with client'],
    title: 'Share with client',
    body: 'One permanent link for your client — no Buffer account or login required. Posts sent to review appear there automatically.',
  },
  {
    id: 'rail',
    target: '[data-tour="rail"]',
    fallbacks: ['aside.gr-rail', '[data-tour="nav-account"]'],
    title: 'Workspace rail',
    body: 'Switch views, check unread client notes on the bell, or open Settings for pillars, your custom client link, and webhook alerts.',
  },
  {
    id: 'done',
    target: null,
    title: 'The loop',
    body: 'You draft and preflight. Your client reviews and approves. Buffer publishes on schedule.',
  },
]

const postClient: TourStep[] = [
  {
    id: 'preview',
    target: '[data-tour="right-stage"]',
    fallbacks: ['text:Live preview'],
    title: 'Live channel preview',
    body: 'Real platform framing and the real character limit, not an estimate.',
  },
  {
    id: 'checks',
    target: '[data-tour="preflight"]',
    fallbacks: ['text:Fits'],
    title: 'Four preflight checks',
    body: 'Fits the channel, has a reachable visual, not already queued, and under the daily limit. All four clear means it is ready.',
  },
  {
    id: 'media',
    target: '[data-tour="preflight"]',
    fallbacks: ['text:This post needs a visual'],
    title: 'Image or video',
    body: 'Buffer fetches media from the link when the post publishes, so preflight verifies it is reachable.',
  },
  {
    id: 'adapt',
    target: '[data-tour="right-stage"]',
    fallbacks: ['[data-tour="preflight"]'],
    title: 'One idea, every channel',
    body: 'Rewrites the same post for your other connected channels, each in its own voice and limit.',
  },
  {
    id: 'send',
    target: '[data-tour="primary-action"]',
    fallbacks: ['text:Send to review'],
    title: 'Send to review',
    body: 'Saves the post as a Buffer draft and moves it to review. Nothing publishes from there without approval.',
  },
]

const postPersonal: TourStep[] = [
  postClient[0],
  postClient[1],
  postClient[2],
  postClient[3],
  {
    id: 'send',
    target: '[data-tour="primary-action"]',
    fallbacks: ['text:Schedule it'],
    title: 'Schedule it',
    body: 'Places the post directly into your Buffer queue at that time — nothing else to do.',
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
 * on the shared link, once, and the button in the header brings it back — the link is the
 * only surface they ever see, so a skip must not be final.
 */
export const CLIENT_TOUR_KEY = 'gr-tour-v1-link'

export const clientLinkTour: TourStep[] = [
  {
    id: 'welcome',
    target: null,
    title: 'Their calendar',
    body: 'Every post here was sent for your review. Nothing publishes until you approve it.',
  },
  {
    id: 'review-list',
    target: '[data-tour="review-list"]',
    fallbacks: ['[data-tour="client-post"]'],
    title: 'Shared posts',
    body: 'Pick any post from the schedule to read it in full and leave feedback.',
  },
  {
    id: 'review-preview',
    target: '[data-tour="review-preview"]',
    title: 'Live channel preview',
    body: 'See the exact copy, media, and platform framing as it will appear when published.',
  },
  {
    id: 'review-notes',
    target: '[data-tour="review-notes"]',
    fallbacks: ['textarea'],
    title: 'Client notes',
    body: 'Leave a note right beside the post so revisions stay in context. The studio is alerted as soon as you send it.',
  },
  {
    id: 'review-approve',
    target: '[data-tour="review-approve"]',
    fallbacks: ['text:Approve'],
    title: 'Approve post',
    body: 'Approving schedules that post in Buffer. Each post is approved individually.',
  },
  {
    id: 'done',
    target: null,
    title: "That's it",
    body: 'A note without approval tells the studio what to revise. You can replay this tour anytime from the header.',
  },
]
