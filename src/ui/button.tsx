import type { ComponentProps, MouseEvent } from 'react'
import { cx } from './cx'
import { VoteLikeIcon, VoteMaybeIcon, VoteNoIcon } from './icons'

type Variant = 'default' | 'primary' | 'danger' | 'quiet'

export const buttonClass = (variant: Variant = 'default') =>
  cx('btn', variant !== 'default' && `btn-${variant}`)

type ButtonProps = ComponentProps<'button'> & {
  variant?: Variant
  /** Em andamento: mantém o foco no botão e ignora novos toques. */
  busy?: boolean
}

export function Button({
  variant,
  busy,
  className,
  onClick,
  type = 'button',
  ...props
}: ButtonProps) {
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (busy) event.preventDefault()
    else onClick?.(event)
  }
  return (
    <button
      type={type}
      className={cx(buttonClass(variant), className)}
      aria-busy={busy || undefined}
      aria-disabled={busy || undefined}
      onClick={handleClick}
      {...props}
    />
  )
}

export type VoteChoice = 'no' | 'maybe' | 'like'
const VOTE_ICON = { no: VoteNoIcon, maybe: VoteMaybeIcon, like: VoteLikeIcon }

type VoteButtonProps = Omit<ComponentProps<'button'>, 'children'> & {
  choice: VoteChoice
  label: string
}

export function VoteButton({ choice, label, className, ...props }: VoteButtonProps) {
  const Icon = VOTE_ICON[choice]
  return (
    <button
      type="button"
      className={cx('vote', `vote-${choice}`, className)}
      aria-label={label}
      {...props}
    >
      <Icon />
    </button>
  )
}
