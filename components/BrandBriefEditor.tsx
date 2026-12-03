'use client'

import type { AccountBrief } from '@/lib/seed'

/**
 * The account's description of itself, in one place.
 *
 * This brief was editable on two screens with two hand-written forms, so the two
 * could disagree — a field added to one was missing from the other, and that is
 * exactly how the goal ended up blank on the profile. One editor, used by the
 * first-run review and by the profile, cannot drift from itself.
 */
export default function BrandBriefEditor({
  brief,
  onChange,
  editing,
  compact = false,
}: {
  brief: AccountBrief
  onChange: (next: AccountBrief) => void
  editing: boolean
  compact?: boolean
}) {
  const patch = (p: Partial<AccountBrief>) => onChange({ ...brief, ...p })

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: compact ? 14 : 18, minWidth: 0 }}>
      <Field label="What this account is" hint="A noun phrase — “a small travel agency”.">
        {editing ? (
          <input
            className="gr-input"
            value={brief.kind}
            onChange={(e) => patch({ kind: e.target.value })}
          />
        ) : (
          <Read>{brief.kind}</Read>
        )}
      </Field>

      <Field label="In one sentence" hint="How the owner would describe it to a friend.">
        {editing ? (
          <input
            className="gr-input"
            value={brief.summary}
            onChange={(e) => patch({ summary: e.target.value })}
          />
        ) : (
          <Read>{brief.summary}</Read>
        )}
      </Field>

      <Field label="Who it is for" hint="Specific enough that you could argue with it.">
        {editing ? (
          <textarea
            className="gr-input"
            value={brief.audience}
            onChange={(e) => patch({ audience: e.target.value })}
            rows={2}
            style={{ lineHeight: 1.5, resize: 'vertical' }}
          />
        ) : (
          <Read>{brief.audience}</Read>
        )}
      </Field>

      <Field label="What it is for" hint="The goal. This goes into every draft.">
        {editing ? (
          <input
            className="gr-input"
            value={brief.goal}
            onChange={(e) => patch({ goal: e.target.value })}
          />
        ) : (
          <Read>{brief.goal}</Read>
        )}
      </Field>

      <Field label="What it is about" hint="Comma separated. Each becomes a week's subject rotation.">
        {editing ? (
          <input
            className="gr-input"
            value={brief.subjects.join(', ')}
            onChange={(e) =>
              patch({ subjects: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })
            }
          />
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
            {brief.subjects.map((s) => (
              <span key={s} className="gr-chip">
                {s}
              </span>
            ))}
          </div>
        )}
      </Field>

      <Field label="What it never does" hint="Comma separated. The negative space that makes it recognisable.">
        {editing ? (
          <input
            className="gr-input"
            value={brief.avoids.join(', ')}
            onChange={(e) =>
              patch({ avoids: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })
            }
          />
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
            {brief.avoids.map((s) => (
              <span key={s} className="gr-chip" style={{ color: 'var(--ink-muted)' }}>
                {s}
              </span>
            ))}
          </div>
        )}
      </Field>
    </div>
  )
}

function Field({ label, hint, children }: { label: string; hint: string; children: React.ReactNode }) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
      <span
        style={{
          fontSize: 'var(--gr-fs-s)',
          fontWeight: 600,
          letterSpacing: '0.02em',
          color: 'var(--ink-muted)',
        }}
      >
        {label}
      </span>
      {children}
      <span style={{ fontSize: 'var(--gr-fs-s)', color: 'var(--ink-subtle)', lineHeight: 1.45 }}>
        {hint}
      </span>
    </label>
  )
}

function Read({ children }: { children: React.ReactNode }) {
  return <p style={{ fontSize: 'var(--gr-fs-m)', lineHeight: 1.55, color: 'var(--ink-muted)' }}>{children}</p>
}
