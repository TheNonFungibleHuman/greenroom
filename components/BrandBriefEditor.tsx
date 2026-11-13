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
    <div style={{ display: 'flex', flexDirection: 'column', gap: compact ? 14 : 18 }}>
      <Field label="What this account is" hint="A noun phrase — “a small travel agency”.">
        {editing ? (
          <input value={brief.kind} onChange={(e) => patch({ kind: e.target.value })} style={field} />
        ) : (
          <Read>{brief.kind}</Read>
        )}
      </Field>

      <Field label="In one sentence" hint="How the owner would describe it to a friend.">
        {editing ? (
          <input value={brief.summary} onChange={(e) => patch({ summary: e.target.value })} style={field} />
        ) : (
          <Read>{brief.summary}</Read>
        )}
      </Field>

      <Field label="Who it is for" hint="Specific enough that you could argue with it.">
        {editing ? (
          <textarea
            value={brief.audience}
            onChange={(e) => patch({ audience: e.target.value })}
            rows={2}
            style={{ ...field, lineHeight: 1.5, resize: 'vertical' }}
          />
        ) : (
          <Read>{brief.audience}</Read>
        )}
      </Field>

      <Field label="What it is for" hint="The goal. This goes into every draft.">
        {editing ? (
          <input value={brief.goal} onChange={(e) => patch({ goal: e.target.value })} style={field} />
        ) : (
          <Read>{brief.goal}</Read>
        )}
      </Field>

      <Field label="What it is about" hint="Comma separated. Each becomes a week's subject rotation.">
        {editing ? (
          <input
            value={brief.subjects.join(', ')}
            onChange={(e) =>
              patch({ subjects: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })
            }
            style={field}
          />
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
            {brief.subjects.map((s) => (
              <span key={s} style={chip}>
                {s}
              </span>
            ))}
          </div>
        )}
      </Field>

      <Field label="What it never does" hint="Comma separated. The negative space that makes it recognisable.">
        {editing ? (
          <input
            value={brief.avoids.join(', ')}
            onChange={(e) =>
              patch({ avoids: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })
            }
            style={field}
          />
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
            {brief.avoids.map((s) => (
              <span key={s} style={{ ...chip, color: 'var(--ink-subtle)' }}>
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
    <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <span
        style={{
          fontSize: 10.5,
          fontWeight: 700,
          letterSpacing: '.08em',
          textTransform: 'uppercase',
          color: 'var(--ink-subtle)',
        }}
      >
        {label}
      </span>
      {children}
      <span style={{ fontSize: 11.5, color: 'var(--ink-subtle)', lineHeight: 1.45 }}>{hint}</span>
    </label>
  )
}

function Read({ children }: { children: React.ReactNode }) {
  return <p style={{ fontSize: 14, lineHeight: 1.55, color: 'var(--ink-muted)' }}>{children}</p>
}

const field: React.CSSProperties = {
  width: '100%',
  background: 'var(--surface)',
  border: '1px solid var(--line)',
  borderRadius: 9,
  padding: '10px 12px',
  fontSize: 14,
  color: 'var(--ink)',
  outline: 'none',
  fontFamily: 'inherit',
}

const chip: React.CSSProperties = {
  fontSize: 12,
  fontWeight: 500,
  color: 'var(--ink-muted)',
  background: 'var(--surface-2)',
  borderRadius: 100,
  padding: '4px 11px',
}
