import { loadJson, storeJson } from './share-store'
import { readOrg } from './data'
import { getSession } from './session'

/**
 * Notes the client left, kept where the owner can find them.
 *
 * Buffer cannot notify anyone here: the note is written with the owner's own token and
 * mentions the owner's own member, so both of Buffer's trigger conditions point at the
 * author. The alert therefore has to come from Greenroom, which is why these live here
 * rather than being read back out of Buffer.
 */
export type Notice = {
  id: string
  at: string
  kind: 'note' | 'approved'
  /** The client's words, verbatim. */
  text: string
  author: string
  /** Which draft it is about, so the row can open it. */
  postId: string
  postText: string
  channelName: string
  weekOffset: number
  read: boolean
}

export type NotifySettings = {
  /** A Slack incoming webhook, or a Telegram sendMessage URL with chat_id on it. */
  webhookUrl: string
  /** Off until they say otherwise; nothing is sent anywhere by default. */
  enabled: boolean
}

const noticesKey = (orgId: string) => `notifications/${encodeURIComponent(orgId)}.json`
const settingsKey = (orgId: string) => `settings/${encodeURIComponent(orgId)}.json`

const MAX = 50

export async function readNotices(orgId: string): Promise<Notice[]> {
  const rows = await loadJson<Notice[]>(noticesKey(orgId))
  return Array.isArray(rows) ? rows : []
}

export async function addNotice(orgId: string, notice: Omit<Notice, 'id' | 'at' | 'read'>) {
  const rows = await readNotices(orgId)
  const next: Notice = {
    ...notice,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    at: new Date().toISOString(),
    read: false,
  }
  await storeJson(noticesKey(orgId), [next, ...rows].slice(0, MAX))
  return next
}

export async function markNoticeRead(orgId: string, id: string) {
  const rows = await readNotices(orgId)
  const next = rows.map((r) => (r.id === id ? { ...r, read: true } : r))
  await storeJson(noticesKey(orgId), next)
  return next
}

export async function readNotifySettings(orgId: string): Promise<NotifySettings> {
  const saved = await loadJson<Partial<NotifySettings>>(settingsKey(orgId))
  return {
    webhookUrl: typeof saved?.webhookUrl === 'string' ? saved.webhookUrl : '',
    enabled: saved?.enabled === true,
  }
}

export async function saveNotifySettings(orgId: string, next: NotifySettings) {
  await storeJson(settingsKey(orgId), next)
  return next
}

/** The organisation behind the current session, or null when there is nobody to notify. */
export async function sessionOrg(): Promise<string | null> {
  // The session already holds it after a sign-in. Asking Buffer first meant the week,
  // the notes inbox and the notification settings all stopped working during a rate
  // limit — for an id we already had.
  try {
    const session = await getSession()
    if (session.orgId) return session.orgId
  } catch {
    /* fall through to the read */
  }
  const found = await readOrg().catch(() => null)
  return found?.orgId ?? null
}

/**
 * Whether this account has a client at all.
 *
 * Notifications exist because a client can leave a note and there is nobody in Buffer to
 * raise it. A personal account writes its own posts and schedules them, so it has no one
 * to hear from — and showing it a bell that never rings is worse than showing nothing.
 */
export async function sessionIsClient(): Promise<boolean> {
  try {
    const session = await getSession()
    return session.accountType === 'client'
  } catch {
    return false
  }
}

/**
 * Send the alert, if they have set one up.
 *
 * Deliberately generic: Slack wants `{ text }`, Telegram wants `{ chat_id, text }`, and
 * a Telegram sendMessage URL carries the chat in its query string. Both shapes are
 * handled so one field in settings serves either.
 *
 * Nothing here is required for the app to work. A webhook that fails costs the alert and
 * nothing else, which is why every path swallows its error.
 */
export async function fireWebhook(url: string, text: string): Promise<boolean> {
  if (!url) return false
  try {
    const parsed = new URL(url)
    const isTelegram = parsed.hostname === 'api.telegram.org'
    const chatId = parsed.searchParams.get('chat_id')
    const body = isTelegram ? { chat_id: chatId, text } : { text }
    const res = await fetch(parsed.toString(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    return res.ok
  } catch {
    return false
  }
}

/** How an alert reads. Reported speech, because the note in Buffer is authored by the owner. */
export function noticeLine(n: Pick<Notice, 'kind' | 'author' | 'text' | 'channelName'>) {
  if (n.kind === 'approved') return `${n.author} approved ${n.channelName}.`
  return `${n.author} left a note on ${n.channelName}: “${n.text}”`
}
