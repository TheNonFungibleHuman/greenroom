'use client'

import { useEffect, useId, useRef, useState } from 'react'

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
  const [busyAction, setBusyAction] = useState<'save' | 'test' | 'disconnect' | null>(null)
  const busy = busyAction !== null
  const [note, setNote] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)

  const dialogRef = useRef<HTMLDialogElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const inputId = useId()
  const titleId = useId()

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
    const dialog = dialogRef.current
    if (!dialog) return
    if (open) {
      if (!dialog.open) {
        dialog.showModal()
        inputRef.current?.focus()
      }
    } else if (dialog.open) {
      dialog.close()
    }
  }, [open])

  // Progressive fallback for browsers without native <dialog closedby="any"> light-dismiss.
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog || !open) return
    if ('closedBy' in HTMLDialogElement.prototype) return

    const outside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect()
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
    }
    let pressedOutside = false
    const onDown = (e: PointerEvent) => {
      pressedOutside = outside(e)
    }
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && outside(e)) setOpen(false)
    }
    dialog.addEventListener('pointerdown', onDown)
    dialog.addEventListener('pointerup', onUp)
    return () => {
      dialog.removeEventListener('pointerdown', onDown)
      dialog.removeEventListener('pointerup', onUp)
    }
  }, [open])

  async function save(test: boolean) {
    setBusyAction('disconnect')
    setErr(null)
    setNote(null)
    try {
      const res = await fetch('/api/notify-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ webhookUrl: url, enabled: true, test }),
      })
      const body = (await res.json().catch(() => ({}))) as {
        ok?: boolean
        saved?: Saved
        message?: string
      }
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
      setBusyAction(null)
    }
  }

  async function disconnect() {
    setBusyAction('disconnect')
    setErr(null)
    setNote(null)
    try {
      const res = await fetch('/api/notify-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ webhookUrl: '', enabled: false }),
      })
      if (!res.ok) {
        setErr('Could not turn off notifications right now.')
        return
      }
      setSaved({ webhookUrl: '', enabled: false })
      setUrl('')
      setNote('Webhook disconnected.')
      setOpen(false)
    } catch {
      setErr('Could not reach the server.')
    } finally {
      setBusyAction(null)
    }
  }

  const connected = !!saved.webhookUrl && saved.enabled

  // Personal accounts schedule their own posts and hear from nobody, so there is no
  // webhook to offer them.
  if (isClient !== true) return null

  return (
    <>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 14,
          flexWrap: 'wrap',
          minWidth: 0,
        }}
      >
        <div style={{ flex: '1 1 260px', minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 'var(--gr-fs-m)', fontWeight: 600, color: 'var(--ink)' }}>
              Notifications
            </span>
            <span className="gr-chip" data-tone={connected ? 'ok' : undefined}>
              {connected ? 'Connected' : 'Off'}
            </span>
          </div>
          <div
            style={{
              fontSize: 'var(--gr-fs-s)',
              color: 'var(--ink-subtle)',
              marginTop: 4,
              lineHeight: 1.5,
            }}
          >
            {connected
              ? 'Client notes and approvals are sent to your webhook.'
              : 'Buffer cannot alert you about a note your own account wrote. Send it to Slack or Telegram instead.'}
          </div>
          {!open && note && (
            <p
              role="status"
              style={{
                fontSize: 'var(--gr-fs-s)',
                color: 'var(--ink-muted)',
                marginTop: 6,
              }}
            >
              {note}
            </p>
          )}
        </div>
        <button
          type="button"
          className="btn-ghost"
          onClick={() => {
            setErr(null)
            setOpen(true)
          }}
        >
          {connected ? 'Change' : 'Set up'}
        </button>
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onClose={() => setOpen(false)}
        {...({ closedby: 'any' } as Record<string, string>)}
        style={{ width: 'min(560px, calc(100vw - 28px))', margin: 'auto' }}
      >
        <div style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h2
              id={titleId}
              style={{
                fontSize: 18,
                fontWeight: 500,
                letterSpacing: '-0.02em',
                margin: 0,
                flex: 1,
              }}
            >
              Send alerts somewhere
            </h2>
            <button
              type="button"
              className="btn-ghost gr-notify-close"
              onClick={() => setOpen(false)}
              aria-label="Close"
            >
              ×
            </button>
          </div>

          <p style={{ fontSize: 'var(--gr-fs-s)', color: 'var(--ink-subtle)', lineHeight: 1.55 }}>
            Paste a webhook URL. Greenroom posts a short message to it whenever a client leaves a note
            or approves a post. Nothing else is sent, and nothing leaves your account.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label
              htmlFor={inputId}
              style={{ fontSize: 'var(--gr-fs-s)', fontWeight: 600, color: 'var(--ink-muted)' }}
            >
              Webhook URL
            </label>
            <input
              ref={inputRef}
              id={inputId}
              className="gr-input"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://hooks.slack.com/services/… or https://api.telegram.org/bot…/sendMessage?chat_id=…"
              spellCheck={false}
            />
          </div>

          <details>
            <summary
              style={{
                fontSize: 'var(--gr-fs-s)',
                fontWeight: 600,
                color: 'var(--ink-muted)',
                cursor: 'pointer',
              }}
            >
              How to get one (Slack or Telegram)
            </summary>
            <div
              style={{
                fontSize: 'var(--gr-fs-s)',
                color: 'var(--ink-subtle)',
                lineHeight: 1.6,
                marginTop: 8,
              }}
            >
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
            <div role="alert" className="gr-chip" data-tone="stop" style={{ height: 'auto', padding: '8px 10px', whiteSpace: 'normal' }}>
              {err}
            </div>
          )}
          {note && (
            <div role="status" className="gr-chip" data-tone="ok" style={{ height: 'auto', padding: '8px 10px', whiteSpace: 'normal' }}>
              {note}
            </div>
          )}

          <div
            style={{
              display: 'flex',
              gap: 8,
              marginTop: 4,
              justifyContent: 'flex-end',
              flexWrap: 'wrap',
            }}
          >
            {connected && (
              <button
                type="button"
                className="btn-ghost"
                onClick={disconnect}
                disabled={busy}
                style={{ marginRight: 'auto' }}
              >
                {busyAction === 'disconnect' ? 'Turning off…' : 'Turn off'}
              </button>
            )}
            <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => save(true)}
              disabled={busy || !url.trim()}
            >
              {busyAction === 'test' ? 'Sending…' : 'Send a test'}
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => save(false)}
              disabled={busy || !url.trim()}
            >
              {busyAction === 'save' ? 'Saving…' : 'Save'}
            </button>
          </div>
        </div>
      </dialog>

      <style>{`
        .gr-notify-close {
          width: 30px;
          height: 30px;
          padding: 0;
          font-size: 16px;
        }
      `}</style>
    </>
  )
}
