import type { ReactNode } from 'react'
import type { CoverName } from './cover-names'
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
const thin = { ...line, strokeWidth: 2 } as const

const drawn = (background: string, drawing: ReactNode) => ({ background, drawing })
const DRAWINGS: Record<CoverName, ReturnType<typeof drawn>> = {
  popcorn: drawn(
    LAVENDER,
    <>
      <circle cx="22" cy="25" r="6" fill={YELLOW} {...line} />
      <circle cx="42" cy="25" r="6" fill={YELLOW} {...line} />
      <circle cx="32" cy="20" r="7" fill={CREAM} {...line} />
      <path d="M17 28h30l-4 28H21Z" fill={CREAM} {...line} />
      <path d="M26 28l1 28M38 28l-1 28" fill="none" stroke={CORAL} strokeWidth="4" />
      <path d="M17 28h30l-4 28H21Z" fill="none" {...line} />
      <path d={sparkle(52, 11, 5)} fill={YELLOW} {...thin} />
    </>,
  ),
  plate: drawn(
    YELLOW,
    <>
      <circle cx="32" cy="34" r="16" fill={CREAM} {...line} />
      <circle cx="32" cy="34" r="9" fill={CORAL} {...thin} />
      <path d="M6 12v12M10 12v12M14 12v12M6 24q4 5 8 0M10 28v26" fill="none" {...line} />
      <path d="M56 10c-5 5-5 15 0 18v26" fill="none" {...line} />
    </>,
  ),
  map: drawn(
    CORAL,
    <>
      <path d="M7 18l16-6 18 6 16-6v34l-16 6-18-6-16 6Z" fill={CREAM} {...line} />
      <path d="M23 12v34M41 18v34" fill="none" {...thin} />
      <path d="M13 42q7-9 14-4t12-8" fill="none" {...thin} stroke={CORAL} strokeDasharray="3 4" />
      <path d="M46 34c-5-6-7-9-7-13a7 7 0 0 1 14 0c0 4-2 7-7 13Z" fill={LAVENDER} {...line} />
      <circle cx="46" cy="21" r="2.5" fill={YELLOW} {...thin} />
    </>,
  ),
  book: drawn(
    LAVENDER,
    <>
      <path d="M32 20c-7-5-15-6-23-4v32c8-2 16-1 23 4Z" fill={CREAM} {...line} />
      <path d="M32 20c7-5 15-6 23-4v32c-8-2-16-1-23 4Z" fill={CREAM} {...line} />
      <path d="M15 24q6-1 11 2M15 31q6-1 11 2M15 38q6-1 11 2" fill="none" {...thin} />
      <path d="M43 18v14l3-3 3 3V17" fill={CORAL} {...thin} />
      <path d={sparkle(10, 9, 5)} fill={YELLOW} {...thin} />
    </>,
  ),
  headphones: drawn(
    CORAL,
    <>
      <path d="M14 40v-8a18 18 0 0 1 36 0v8" fill="none" {...line} strokeWidth={5} />
      <rect x="8" y="36" width="12" height="18" rx="5" fill={LAVENDER} {...line} />
      <rect x="44" y="36" width="12" height="18" rx="5" fill={LAVENDER} {...line} />
      <path d="M29 36v-10l8-2v10" fill="none" {...thin} />
      <circle cx="27" cy="37" r="3" fill={YELLOW} {...thin} />
      <circle cx="35" cy="35" r="3" fill={YELLOW} {...thin} />
    </>,
  ),
  gamepad: drawn(
    YELLOW,
    <>
      <path
        d="M15 22h34c7 0 10 7 10 16s-3 15-9 15c-4 0-6-4-9-7H23c-3 3-5 7-9 7-6 0-9-6-9-15s3-16 10-16Z"
        fill={LAVENDER}
        {...line}
      />
      <path d="M15 35h10M20 30v10" fill="none" {...line} />
      <circle cx="43" cy="32" r="3" fill={CORAL} {...thin} />
      <circle cx="49" cy="38" r="3" fill={CREAM} {...thin} />
      <path d={sparkle(32, 10, 5)} fill={CREAM} {...thin} />
    </>,
  ),
  suitcase: drawn(
    LAVENDER,
    <>
      <path d="M25 20v-6h14v6" fill="none" {...line} />
      <rect x="10" y="20" width="44" height="32" rx="5" fill={YELLOW} {...line} />
      <path d="M20 20v32M44 20v32" fill="none" {...line} />
      <circle cx="32" cy="36" r="5" fill={CORAL} {...thin} />
      <path d="M17 56h0M47 56h0" fill="none" {...line} strokeWidth={5} />
    </>,
  ),
  tv: drawn(
    CORAL,
    <>
      <path d="M22 8l10 11L43 6" fill="none" {...line} />
      <path d="M18 52l-4 6M46 52l4 6" fill="none" {...line} />
      <rect x="7" y="19" width="50" height="34" rx="7" fill={LAVENDER} {...line} />
      <rect x="13" y="25" width="29" height="22" rx="5" fill={CREAM} {...line} />
      <path d={sparkle(27, 36, 8)} fill={YELLOW} {...thin} />
      <circle cx="49.5" cy="30" r="2.5" fill={YELLOW} {...thin} />
      <path d="M47 38h5M47 43h5" fill="none" {...thin} />
    </>,
  ),
  star: drawn(
    INK,
    <>
      <path d={sparkle(32, 32, 22, 22, 0.2)} fill={YELLOW} />
      <path d={sparkle(52, 13, 6)} fill={CREAM} />
      <circle cx="13" cy="51" r="4" fill={CORAL} />
      <circle cx="51" cy="50" r="2" fill={LAVENDER} />
    </>,
  ),
}

type CoverProps = { name: CoverName; className?: string }

/** Decorativa: o nome do universo sempre aparece escrito ao lado. */
export function UniverseCover({ name, className }: CoverProps) {
  const { background, drawing } = DRAWINGS[name]
  return (
    <span className={cx('universe-cover', className)} style={{ background }} aria-hidden="true">
      <svg viewBox="0 0 64 64">{drawing}</svg>
    </span>
  )
}
