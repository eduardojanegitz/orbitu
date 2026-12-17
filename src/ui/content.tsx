import type { ReactNode } from 'react'
import { cx } from './cx'
import { CompletedIcon, InactiveIcon, PendingIcon, PlannedIcon, sparkle } from './icons'

export const Tag = ({ children }: { children: ReactNode }) => (
  <span className="tag">{children}</span>
)

export type MatchState = 'pending' | 'planned' | 'completed' | 'inactive'
const STATE_ICON = {
  pending: PendingIcon,
  planned: PlannedIcon,
  completed: CompletedIcon,
  inactive: InactiveIcon,
}

export function Status({ state, label }: { state: MatchState; label: string }) {
  const Icon = STATE_ICON[state]
  return (
    <span className="status">
      <Icon />
      {label}
    </span>
  )
}

/** Ocupa o lugar de uma imagem que pode conter spoiler. */
export function SpoilerVeil({ label }: { label: string }) {
  return (
    <div className="veil">
      <svg viewBox="0 0 220 220" width="150" role="img" aria-label={label}>
        <circle cx="110" cy="110" r="92" fill="currentColor" />
        <path
          d={sparkle(110, 110, 58, 42)}
          transform="rotate(14 110 110)"
          fill="var(--color-highlight)"
        />
        <path
          d="M6 140Q110 196 214 78"
          fill="none"
          stroke="var(--color-vote-no)"
          strokeWidth="13"
          strokeLinecap="round"
        />
      </svg>
    </div>
  )
}

type ContentCardProps = { art: ReactNode; tag: string; title: string; children: ReactNode }

export function ContentCard({ art, tag, title, children }: ContentCardProps) {
  return (
    <article className="card">
      <div className="card-art">{art}</div>
      <div className="card-copy">
        <Tag>{tag}</Tag>
        <h3>{title}</h3>
        {children}
      </div>
    </article>
  )
}

type MatchRowProps = { art: ReactNode; title: string; state: MatchState; stateLabel: string }

export function MatchRow({ art, title, state, stateLabel }: MatchRowProps) {
  return (
    <div className={cx('match-row', state === 'inactive' && 'inactive')}>
      <div className="thumb">{art}</div>
      <div>
        <h4>{title}</h4>
        <Status state={state} label={stateLabel} />
      </div>
    </div>
  )
}

export const ChatBubble = ({ mine, children }: { mine?: boolean; children: ReactNode }) => (
  <div className={cx('bubble', mine && 'mine')}>{children}</div>
)
