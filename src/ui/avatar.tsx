import type { ReactNode } from 'react'
import { AVATARS, type AvatarName } from './avatar-names'
import { cx } from './cx'
import { sparkle } from './icons'

const INK = 'var(--color-on-vivid)'
const CORAL = 'var(--color-accent)'
const YELLOW = 'var(--color-highlight)'
const LAVENDER = 'var(--color-companion)'
const CREAM = 'var(--color-vote-no)'
const line = {
  stroke: INK,
  strokeWidth: 3,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const

const drawn = (background: string, drawing: ReactNode) => ({ background, drawing })
const DRAWINGS: Record<AvatarName, ReturnType<typeof drawn>> = {
  galaxy: drawn(
    INK,
    <>
      <path
        d="M32 32c0-6 9-6 9 1s-8 12-16 9-11-13-5-21 18-9 26-2"
        fill="none"
        stroke={LAVENDER}
        strokeWidth="6"
        strokeLinecap="round"
      />
      <circle cx="32" cy="32" r="5" fill={YELLOW} />
      <path d={sparkle(50, 44, 6)} fill={CREAM} />
      <path d={sparkle(16, 14, 4)} fill={CREAM} />
    </>,
  ),
  moon: drawn(
    LAVENDER,
    <>
      <path d="M40 12a21 21 0 1 0 11 30A18 18 0 0 1 40 12Z" fill={CREAM} {...line} />
      <path d={sparkle(47, 22, 7)} fill={YELLOW} {...line} strokeWidth={2} />
    </>,
  ),
  sun: drawn(
    CORAL,
    <>
      <path
        d="M32 8v7M32 49v7M8 32h7M49 32h7M15 15l5 5M44 44l5 5M49 15l-5 5M20 44l-5 5"
        fill="none"
        {...line}
        strokeWidth={4}
      />
      <circle cx="32" cy="32" r="12" fill={YELLOW} {...line} />
    </>,
  ),
  comet: drawn(
    YELLOW,
    <>
      <path d="M8 18Q28 18 41 32L32 41Q20 28 8 34L16 27Z" fill={CREAM} {...line} />
      <circle cx="41" cy="41" r="11" fill={CORAL} {...line} />
    </>,
  ),
  rocket: drawn(
    LAVENDER,
    <g transform="rotate(35 32 32)">
      <path d="M24 46h16l-8 11Z" fill={YELLOW} {...line} />
      <path d="M22 32l-8 12h10M42 32l8 12H40" fill={CORAL} {...line} />
      <path d="M32 7c8 7 11 18 8 39H24C21 25 24 14 32 7Z" fill={CREAM} {...line} />
      <circle cx="32" cy="26" r="5" fill={CORAL} {...line} />
    </g>,
  ),
  satellite: drawn(
    CORAL,
    <g transform="rotate(-35 32 32)">
      <path d="M20 32h24" fill="none" {...line} />
      <path d="M6 24h14v16H6ZM44 24h14v16H44Z" fill={LAVENDER} {...line} />
      <path d="M13 24v16M51 24v16" fill="none" {...line} strokeWidth={2} />
      <path d="M25 22h14v20H25Z" fill={CREAM} {...line} />
      <path d="M32 22v-7" fill="none" {...line} />
      <circle cx="32" cy="13" r="3" fill={YELLOW} {...line} />
    </g>,
  ),
  eclipse: drawn(
    YELLOW,
    <>
      <circle cx="32" cy="32" r="19" fill={CREAM} {...line} />
      <circle cx="37" cy="29" r="16" fill={INK} />
      <path d={sparkle(17, 45, 7)} fill={CORAL} {...line} strokeWidth={2} />
    </>,
  ),
  telescope: drawn(
    CREAM,
    <>
      <path d="M31 38l-9 17M33 38l9 17" fill="none" {...line} strokeWidth={4} />
      <path d="M11 35L40 19l6 11L16 44Z" fill={CORAL} {...line} />
      <path d="M38 14l8-4 9 17-8 4Z" fill={LAVENDER} {...line} />
      <circle cx="32" cy="38" r="4" fill={YELLOW} {...line} />
    </>,
  ),
}

/** O primeiro caractere visível, para nomes que começam com emoji ou acento composto. */
const initial = (name: string) => [...new Intl.Segmenter().segment(name)][0]?.segment

type AvatarProps = { name: string; avatar: string | null; className?: string }

/** Decorativo: o nome da pessoa sempre aparece escrito ao lado. */
export function Avatar({ name, avatar, className }: AvatarProps) {
  const known = AVATARS.find((option) => option === avatar)
  if (!known)
    return (
      <span className={cx('avatar', className)} aria-hidden="true">
        {initial(name)}
      </span>
    )
  const { background, drawing } = DRAWINGS[known]
  return (
    <span className={cx('avatar', className)} style={{ background }} aria-hidden="true">
      <svg viewBox="0 0 64 64">{drawing}</svg>
    </span>
  )
}
