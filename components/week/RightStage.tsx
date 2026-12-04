'use client'

import { useEffect, useRef } from 'react'
import AgentThread, { type Msg } from '@/components/AgentThread'
import Preflight, { type Draft } from '@/components/Preflight'
import type { PostEvent } from '@/lib/audit'
import type { Brand } from '@/lib/data'

const QUICK_CHIPS: Array<{ label: string; kind: 'plan' | 'prompt'; prompt?: string }> = [
  { label: 'Plan this week', kind: 'plan' },
  { label: 'Tighten hooks', kind: 'prompt', prompt: 'Tighten the opening line of the selected post so it lands faster.' },
  { label: 'Check mix', kind: 'prompt', prompt: 'Check the pillar mix and visual coverage across this week.' },
]

export default function RightStage({
  mode,
  onModeChange,
  openMobile,
  onCloseMobile,
  brand,
  selectedDraft,
  queued,
  atLimit,
  dailyUsage,
  notes,
  onReplyNote,
  focusNote,
  postState,
  auditEvents,
  shareUrl,
  draftCount,
  thread,
  planning,
  thinking,
  chat,
  onChatChange,
  onAsk,
  onDecide,
  onPlan,
  onClosePost,
  onSendDraft,
  onUpdateDraft,
  onAddVariant,
  onEditDraft,
  onPullDraft,
  onCopyShare,
  animatePostSwap = true,
}: {
  mode: 'post' | 'assistant'
  onModeChange: (next: 'post' | 'assistant') => void
  openMobile: boolean
  onCloseMobile: () => void
  brand: Brand | null
  selectedDraft: Draft | null
  queued: Array<{ channelId: string; text: string }>
  atLimit: Record<string, boolean>
  dailyUsage: { used: number; limit: number }
  notes: Array<{ id: string; authorName: string; authorRole?: 'client' | 'owner'; text: string; createdAt: string }>
  onReplyNote?: (postId: string, text: string) => Promise<boolean>
  focusNote: boolean
  postState?: 'in-review' | 'cleared'
  auditEvents: PostEvent[]
  shareUrl: string | null
  draftCount: number
  thread: Msg[]
  planning: boolean
  thinking: boolean
  chat: string
  onChatChange: (value: string) => void
  onAsk: (overrideText?: string) => void
  onDecide: (action: string, id: string) => void
  onPlan: () => void
  onClosePost: () => void
  onSendDraft: (draft: Draft) => void
  onUpdateDraft: (patch: Partial<Draft>) => void
  onAddVariant: (variant: Draft) => void
  onEditDraft: (draft: Draft) => void
  onPullDraft: (draft: Draft) => void
  onCopyShare: (url: string) => void
  animatePostSwap?: boolean
}) {
  const scrollEndRef = useRef<HTMLDivElement>(null)
  const prevModeRef = useRef(mode)
  const modeJustChanged = prevModeRef.current !== mode
  useEffect(() => {
    prevModeRef.current = mode
  }, [mode])
  const aiBusy = planning || thinking
  const hasPendingDecision = thread.some((m) => m.kind === 'decision')
  const assistantAlert = aiBusy || hasPendingDecision

  useEffect(() => {
    if (mode !== 'assistant') return
    scrollEndRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' })
  }, [mode, thread.length, aiBusy])

  useEffect(() => {
    if (!openMobile) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [openMobile, onCloseMobile])

  function handleTabKeyDown(e: React.KeyboardEvent<HTMLButtonElement>, current: 'post' | 'assistant') {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'Home' || e.key === 'End') {
      e.preventDefault()
      onModeChange(current === 'post' ? 'assistant' : 'post')
    }
  }

  return (
    <>
      <div
        aria-hidden="true"
        className="gr-stage-backdrop"
        data-open={openMobile ? 'true' : 'false'}
        onClick={onCloseMobile}
      />

      <aside
        id="agent-panel"
        data-tour="right-stage"
        data-mobile-open={openMobile ? 'true' : 'false'}
        aria-label={mode === 'post' ? 'Post inspector' : 'Greenroom assistant'}
        className="gr-stage-panel"
      >
        {/* Top bar: mode switcher + mobile close */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '14px 16px 12px',
            boxShadow: 'inset 0 -1px 0 var(--line)',
            flex: '0 0 auto',
          }}
        >
          <div
            role="tablist"
            aria-label="Stage mode"
            data-tour="stage-mode"
            className="gr-stage-seg"
          >
            <span
              aria-hidden="true"
              className="gr-stage-seg-pill"
              style={{
                transform: `translateX(${mode === 'assistant' ? '100%' : '0%'})`,
              }}
            />
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'post'}
              tabIndex={mode === 'post' ? 0 : -1}
              onClick={() => onModeChange('post')}
              onKeyDown={(e) => handleTabKeyDown(e, 'post')}
              className="gr-stage-seg-tab"
            >
              Post
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'assistant'}
              tabIndex={mode === 'assistant' ? 0 : -1}
              onClick={() => onModeChange('assistant')}
              onKeyDown={(e) => handleTabKeyDown(e, 'assistant')}
              className="gr-stage-seg-tab"
            >
              <span>Assistant</span>
              {assistantAlert && (
                <span
                  aria-label={aiBusy ? 'Assistant working' : 'Decision waiting'}
                  className="gr-lamp gr-lamp-wait"
                  style={{ width: 7, height: 7 }}
                />
              )}
            </button>
          </div>

          <button
            type="button"
            className="btn-ghost gr-stage-close"
            onClick={onCloseMobile}
            aria-label="Close panel"
            style={{
              width: 32,
              height: 32,
              padding: 0,
              borderRadius: 'var(--gr-r-ctl)',
              fontSize: 16,
              lineHeight: 1,
            }}
          >
            ×
          </button>
        </div>

        {/* Mode 1: Post Inspector */}
        {mode === 'post' && (
          <div
            key="mode-post"
            role="tabpanel"
            aria-label="Post inspector"
            className={modeJustChanged ? 'gr-swap-in' : undefined}
            style={{
              flex: 1,
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            {selectedDraft && brand ? (
              <div
                key={selectedDraft.id}
                className={animatePostSwap && !modeJustChanged ? 'gr-swap-in' : undefined}
                style={{
                  flex: 1,
                  minHeight: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  overflow: 'hidden',
                }}
              >
                <Preflight
                  draft={selectedDraft}
                  channels={brand.channels}
                  queued={queued}
                  atLimit={atLimit}
                  notes={notes}
                  onReplyNote={onReplyNote ? (text) => onReplyNote(selectedDraft.id, text) : undefined}
                  focusNote={focusNote}
                  onClose={onClosePost}
                  onSend={onSendDraft}
                  sendLabel={brand.accountType === 'client' ? 'Send to review' : 'Schedule it'}
                  postState={postState}
                  onUpdate={onUpdateDraft}
                  onAddVariant={onAddVariant}
                  mode="inspector"
                  auditEvents={auditEvents}
                  dailyUsage={dailyUsage}
                  shareUrl={shareUrl ?? undefined}
                  accountType={brand.accountType}
                  onEdit={() => onEditDraft(selectedDraft)}
                  onPull={() => onPullDraft(selectedDraft)}
                />
              </div>
            ) : (
              <div
                style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  alignItems: 'flex-start',
                  gap: 14,
                  padding: 24,
                }}
              >
                <div
                  style={{
                    width: '100%',
                    borderRadius: 'var(--gr-r-card)',
                    background: 'var(--gr-lift-1)',
                    boxShadow: 'inset 0 0 0 1px var(--line)',
                    padding: '20px 18px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="gr-lamp gr-lamp-wait" />
                    <span style={{ fontSize: 'var(--gr-fs-s)', fontWeight: 600, color: 'var(--ink-muted)' }}>
                      Inspector ready
                    </span>
                  </div>
                  <p style={{ fontSize: 'var(--gr-fs-m)', color: 'var(--ink)', lineHeight: 1.5 }}>
                    Select a post or open slot, or let Greenroom draft the week.
                  </p>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      onModeChange('assistant')
                      onPlan()
                    }}
                    disabled={planning}
                    style={{ alignSelf: 'flex-start' }}
                  >
                    {planning ? 'Planning…' : 'Plan with AI'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Mode 2: Assistant */}
        {mode === 'assistant' && (
          <div
            key="mode-assistant"
            role="tabpanel"
            aria-label="Assistant"
            className="gr-swap-in"
            style={{
              flex: 1,
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                padding: '10px 16px',
                boxShadow: 'inset 0 -1px 0 var(--line)',
                flex: '0 0 auto',
              }}
            >
              <span style={{ fontSize: 'var(--gr-fs-s)', color: 'var(--ink-muted)' }}>
                {aiBusy ? 'Working on this week…' : 'Standing by'}
              </span>
              {draftCount > 0 && (
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={onPlan}
                  disabled={aiBusy}
                  style={{
                    height: 28,
                    padding: '0 10px',
                    fontSize: 'var(--gr-fs-s)',
                    borderRadius: 'var(--gr-r-ctl)',
                    opacity: aiBusy ? 0.55 : 1,
                  }}
                >
                  {planning ? 'Planning…' : 'Re-plan week'}
                </button>
              )}
            </div>

            <div
              style={{
                flex: 1,
                minHeight: 0,
                overflowY: 'auto',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
              }}
            >
              <AgentThread thread={thread} busy={aiBusy} onDecide={onDecide} />
              <div ref={scrollEndRef} />
            </div>

            {brand?.accountType === 'client' && shareUrl && (
              <div
                style={{
                  margin: '0 16px 10px',
                  padding: '10px 12px',
                  borderRadius: 'var(--gr-r-card)',
                  background: 'var(--gr-lift-1)',
                  boxShadow: 'inset 0 0 0 1px var(--line-2)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  flex: '0 0 auto',
                }}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: 'var(--gr-fs-s)', fontWeight: 600, color: 'var(--ink-muted)' }}>
                    Client review link
                  </div>
                  <a
                    href={shareUrl}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: 'block',
                      fontSize: 'var(--gr-fs-s)',
                      color: 'var(--ink)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {shareUrl.replace(/^https?:\/\//, '')}
                  </a>
                </div>
                <a
                  href="/profile"
                  className="btn-ghost"
                  style={{
                    fontSize: 'var(--gr-fs-s)',
                    padding: '6px 10px',
                    textDecoration: 'none',
                    flexShrink: 0,
                  }}
                >
                  Edit
                </a>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => onCopyShare(shareUrl)}
                  style={{ height: 28, padding: '0 10px', fontSize: 'var(--gr-fs-s)', flex: '0 0 auto' }}
                >
                  Copy
                </button>
              </div>
            )}

            {/* Quick action chips + composer */}
            <div
              style={{
                padding: '10px 16px 14px',
                boxShadow: 'inset 0 1px 0 var(--line)',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                flex: '0 0 auto',
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {QUICK_CHIPS.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    className="btn-ghost"
                    disabled={aiBusy}
                    onClick={() => {
                      if (chip.kind === 'plan') onPlan()
                      else if (chip.prompt) onAsk(chip.prompt)
                    }}
                    style={{
                      height: 28,
                      padding: '0 10px',
                      fontSize: 'var(--gr-fs-s)',
                      borderRadius: 'var(--gr-r-ctl)',
                      opacity: aiBusy ? 0.55 : 1,
                    }}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  onAsk()
                }}
                style={{ display: 'flex', gap: 8, alignItems: 'center' }}
              >
                <input
                  className="gr-input"
                  value={chat}
                  onChange={(e) => onChatChange(e.target.value)}
                  placeholder={draftCount ? 'Ask for a change, or what needs a visual…' : 'Ask for anything…'}
                  style={{ flex: 1, minWidth: 0, height: 36 }}
                />
                <button
                  type="submit"
                  className="btn"
                  disabled={aiBusy || !chat.trim()}
                  aria-label="Send message"
                  style={{
                    height: 36,
                    padding: '0 14px',
                    borderRadius: 'var(--gr-r-ctl)',
                    flex: '0 0 auto',
                  }}
                >
                  Send
                </button>
              </form>
            </div>
          </div>
        )}
      </aside>

      <style>{`
        .gr-stage-seg {
          position: relative;
          flex: 1;
          display: grid;
          grid-template-columns: 1fr 1fr;
          align-items: center;
          padding: 3px;
          border-radius: var(--gr-r-ctl);
          background: var(--gr-well);
          box-shadow:
            inset 0 0 0 1px var(--line),
            inset 0 1px 2px color-mix(in srgb, var(--ink) 16%, transparent);
        }
        .gr-stage-seg-pill {
          position: absolute;
          left: 3px;
          top: 3px;
          bottom: 3px;
          width: calc((100% - 6px) / 2);
          border-radius: var(--gr-r-in);
          background: var(--gr-lift-3);
          box-shadow:
            inset 0 0 0 1px var(--line),
            inset 0 1px 0 var(--gr-hi);
          transition: transform 220ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1));
          pointer-events: none;
        }
        .gr-stage-seg-tab {
          position: relative;
          z-index: 1;
          width: 100%;
          min-height: 30px;
          padding: 0 12px;
          border: 0;
          border-radius: var(--gr-r-in);
          background: transparent;
          color: var(--ink-muted);
          font-size: var(--gr-fs-m);
          font-weight: 500;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          transition:
            color 150ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1)),
            transform 120ms var(--ease-emil-out, cubic-bezier(0.23, 1, 0.32, 1));
        }
        @media (hover: hover) and (pointer: fine) {
          .gr-stage-seg-tab:hover {
            color: var(--ink);
          }
        }
        .gr-stage-seg-tab:active {
          transform: scale(0.97);
        }
        .gr-stage-seg-tab[aria-selected='true'] {
          color: var(--ink);
        }
        .gr-stage-panel {
          position: sticky;
          top: 8px;
          height: calc(100svh - 16px);
          margin: 8px 8px 8px 0;
          width: 432px;
          border-radius: var(--gr-r-panel);
          background: var(--surface);
          box-shadow:
            inset 0 0 0 1px var(--line),
            inset 0 1px 0 var(--gr-hi),
            var(--gr-float-shadow);
          display: flex;
          flex-direction: column;
          overflow: hidden;
          min-width: 0;
          min-height: 0;
        }
        .gr-stage-close {
          display: none;
        }
        .gr-stage-backdrop {
          display: none;
        }
        @media (max-width: 1179px) {
          .gr-stage-backdrop {
            display: block;
            position: fixed;
            inset: 0;
            z-index: 70;
            background: color-mix(in srgb, var(--ground) 68%, transparent);
            backdrop-filter: blur(2px);
            opacity: 0;
            pointer-events: none;
            transition: opacity 200ms var(--ease-emil-drawer, cubic-bezier(0.32, 0.72, 0, 1));
          }
          .gr-stage-backdrop[data-open='true'] {
            opacity: 1;
            pointer-events: auto;
            transition: opacity 280ms var(--ease-emil-drawer, cubic-bezier(0.32, 0.72, 0, 1));
          }
          .gr-stage-panel {
            position: fixed;
            top: 8px;
            right: 8px;
            bottom: 8px;
            z-index: 75;
            margin: 0;
            height: calc(100svh - 16px);
            width: min(432px, calc(100vw - 16px));
            transform: translateX(calc(100% + 24px));
            transition: transform 200ms var(--ease-emil-drawer, cubic-bezier(0.32, 0.72, 0, 1));
            pointer-events: none;
          }
          .gr-stage-panel[data-mobile-open='true'] {
            transform: translateX(0);
            transition: transform 280ms var(--ease-emil-drawer, cubic-bezier(0.32, 0.72, 0, 1));
            pointer-events: auto;
          }
          .gr-stage-close {
            display: inline-grid;
            place-items: center;
          }
        }
        @media (max-width: 600px) {
          .gr-stage-panel {
            top: auto;
            left: 0;
            right: 0;
            bottom: 0;
            width: 100%;
            height: min(88svh, 760px);
            border-radius: var(--gr-r-panel) var(--gr-r-panel) 0 0;
            transform: translateY(105%);
          }
          .gr-stage-panel[data-mobile-open='true'] {
            transform: translateY(0);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .gr-stage-seg-pill,
          .gr-stage-seg-tab,
          .gr-stage-backdrop,
          .gr-stage-panel {
            transition: none !important;
          }
        }
      `}</style>
    </>
  )
}
