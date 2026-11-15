'use client'

import { useEffect, useState } from 'react'

type Saved = { webhookUrl: string; enabled: boolean }

/**
 * Where the alerts go.
 *
 * Greenroom does not ship a provider of its own: it accepts any https endpoint that
 * takes a JSON POST with a `text` field, which is what Slack's incoming webhooks and
 * Telegram's sendMessage both do. That keeps one field serving both, and leaves the
 * choice with the person rather than with us.
 */
export default function NotifySettings() {
  const [saved, setSaved] = useState<Saved>({ webhookUrl: '', enabled: false })
  const [isClient, setIsClient] = useState<boolean | null>(null)
  const [open, setOpen] = useState(false)
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/notify-settings', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((b: (Saved & { client?: boolean }) | null) => {
        if (b) {
          setIsClient(b.client !== false)
          setSaved(b)
          setUrl(b.webhookUrl ?? '')
        }
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  async function save(test: boolean) {
    setBusy(true)
    setErr(null)
    setNote(null)
    try {
      const res = await fetch('/api/notify-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ webhookUrl: url, enabled: true, test }),
      })
      const body = (await res.json()) as { ok?: boolean; saved?: Saved; message?: string }
      if (!res.ok || !body.ok) {
        setErr(body.message ?? 'That did not save.')
        return
      }
      if (body.saved) setSaved(body.saved)
      setNote(body.message ?? 'Saved. Notes and approvals will arrive there.')
      if (!test) setOpen(false)
    } catch {
      setErr('Could not reach the server.')
    } finally {
      setBusy(false)
    }
  }

  async function disconnect() {
    await fetch('/api/notify-settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ webhookUrl: '', enabled: false }),
    }).catch(() => {})
    setSaved({ webhookUrl: '', enabled: false })
    setUrl('')
    setOpen(false)
  }

  const connected = !!saved.webhookUrl && saved.enabled

  // Personal accounts schedule their own posts and hear from nobody, so there is no
  // webhook to offer them.
  if (isClient !== true) return null

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 13.5, fontWeight: 600 }}>Notifications</div>
          <div style={{ fontSize: 12, color: 'var(--ink-subtle)', marginTop: 2, lineHeight: 1.5 }}>
            {connected
              ? 'Client notes and approvals are sent to your webhook.'
              : 'Buffer cannot alert you about a note your own account wrote. Send it to Slack or Telegram instead.'}
          </div>
        </div>
        <button className="btn-ghost" onClick={() => setOpen(true)} style={small}>
          {connected ? 'Change' : 'Set up'}
        </button>
      </div>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Notification webhook"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setOpen(false)
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            background: 'rgba(0,0,0,.42)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <div
            className="card"
            style={{ width: 'min(560px, 100%)', maxHeight: '86vh', overflowY: 'auto', padding: '22px 24px' }}
          >
            <h2 style={{ ...h2, marginTop: 0 }}>Send alerts somewhere</h2>
            <p style={{ fontSize: 12.5, color: 'var(--ink-subtle)', lineHeight: 1.55, marginTop: -4 }}>
              Paste a webhook URL. Greenroom posts a short message to it whenever a client leaves a note
              or approves a post. Nothing else is sent, and nothing leaves your account.
            </p>

            <label htmlFor="hook" style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-muted)' }}>
              Webhook URL
            </label>
            <input
              id="hook"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://hooks.slack.com/services/… or https://api.telegram.org/bot…/sendMessage?chat_id=…"
              spellCheck={false}
              style={{
                width: '100%',
                marginTop: 6,
                padding: '10px 12px',
                borderRadius: 8,
                border: '1px solid var(--line)',
                background: 'var(--surface)',
                color: 'var(--ink)',
                fontSize: 12.5,
                fontFamily: 'inherit',
              }}
            />

            <details style={{ marginTop: 14 }}>
              <summary style={{ fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}>
                How to get one (Slack or Telegram)
              </summary>
              <div style={{ fontSize: 12.5, color: 'var(--ink-subtle)', lineHeight: 1.6, marginTop: 8 }}>
                <p style={{ margin: '0 0 6px', fontWeight: 600, color: 'var(--ink)' }}>Slack</p>
                <ol style={{ margin: '0 0 12px 18px', padding: 0 }}>
                  <li>Open api.slack.com/apps and create an app (From scratch).</li>
                  <li>In the app, open Incoming Webhooks and switch it on.</li>
                  <li>Add a webhook to the channel you want, and copy the URL.</li>
                  <li>It starts with https://hooks.slack.com/services/ — paste it above.</li>
                </ol>

                <p style={{ margin: '0 0 6px', fontWeight: 600, color: 'var(--ink)' }}>Telegram</p>
                <ol style={{ margin: '0 0 8px 18px', padding: 0 }}>
                  <li>Message @BotFather and send /newbot. It replies with a token.</li>
                  <li>Send your new bot any message, so it can see your chat.</li>
                  <li>
                    Open <code>https://api.telegram.org/bot&lt;TOKEN&gt;/getUpdates</code> and copy the
                    number after &quot;chat&quot;:&#123;&quot;id&quot;:…
                  </li>
                  <li>
                    Paste{' '}
                    <code>https://api.telegram.org/bot&lt;TOKEN&gt;/sendMessage?chat_id=&lt;CHAT_ID&gt;</code>
                  </li>
                </ol>
                <p style={{ margin: 0 }}>
                  Leave it empty and nothing is sent — the bell in the app still counts unread notes.
                </p>
              </div>
            </details>

            {err && (
              <p role="alert" style={{ color: 'var(--stop, #b4453a)', fontSize: 12.5, marginTop: 10 }}>
                {err}
              </p>
            )}
            {note && (
              <p role="status" style={{ color: 'var(--ink-muted)', fontSize: 12.5, marginTop: 10 }}>
                {note}
              </p>
            )}

            <div style={{ display: 'flex', gap: 8, marginTop: 18, justifyContent: 'flex-end' }}>
              {connected && (
                <button className="btn-ghost" onClick={disconnect} style={{ ...small, marginRight: 'auto' }}>
                  Turn off
                </button>
              )}
              <button className="btn-ghost" onClick={() => setOpen(false)} style={small}>
                Cancel
              </button>
              <button className="btn-ghost" onClick={() => save(true)} disabled={busy || !url} style={small}>
                Send a test
              </button>
              <button className="btn" onClick={() => save(false)} disabled={busy || !url} style={small}>
                {busy ? 'Saving…' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

const h2: React.CSSProperties = { fontSize: 15, fontWeight: 600, margin: 0 }
const small: React.CSSProperties = { fontSize: 12, padding: '6px 12px' }
