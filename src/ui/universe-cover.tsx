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
  beach: drawn(
    LAVENDER,
    <>
      <path d="M8 53q24-15 48 0Z" fill={CREAM} {...line} />
      <g transform="rotate(-14 30 28)">
        <path d="M30 27v24" fill="none" {...line} />
        <path d="M12 27a18 18 0 0 1 36 0Z" fill={YELLOW} {...line} />
        <path d="M24 27q0-11 6-18 6 7 6 18Z" fill={CORAL} {...thin} />
      </g>
      <circle cx="47" cy="43" r="5" fill={CORAL} {...line} />
      <path d="M8 59q4-4 8 0t8 0 8 0 8 0 8 0 8 0" fill="none" {...thin} />
    </>,
  ),
  city: drawn(
    YELLOW,
    <>
      <path d="M31.5 14V6" fill="none" {...line} />
      <rect x="23" y="14" width="17" height="40" rx="2" fill={LAVENDER} {...line} />
      <rect x="9" y="28" width="14" height="26" rx="2" fill={CREAM} {...line} />
      <rect x="40" y="33" width="15" height="21" rx="2" fill={CORAL} {...line} />
      <path
        d="M28 21h2M34 21h2M28 28h2M34 28h2M28 35h2M34 35h2M28 42h2M34 42h2M14 35h4M14 42h4M45 40h5M45 47h5"
        fill="none"
        {...thin}
      />
      <path d="M5 54h54" fill="none" {...line} />
      <path d={sparkle(51, 17, 6)} fill={CREAM} {...thin} />
    </>,
  ),
  mountain: drawn(
    CORAL,
    <>
      <circle cx="49" cy="17" r="7" fill={YELLOW} {...line} />
      <path d="M27 52 44 26l16 26Z" fill={CREAM} {...line} />
      <path d="M4 52 25 13l21 39Z" fill={LAVENDER} {...line} />
      <path d="M25 13l-8 15 5-2 3 4 4-4 4 2Z" fill={CREAM} {...line} />
      <path d="M36 52l8-12 8 12Z" fill={YELLOW} {...line} />
      <path d="M44 45v7" fill="none" {...thin} />
    </>,
  ),
  waterfall: drawn(
    YELLOW,
    <>
      <path d="M22 17q10-6 20 0v34H22Z" fill={CREAM} {...line} />
      <path
        d="M28 23v18M35 21v10M35 37v8"
        fill="none"
        {...thin}
        stroke={LAVENDER}
        strokeWidth={3}
      />
      <path d="M6 53V21q0-8 8-8 10 0 10 8v32Z" fill={CORAL} {...line} />
      <path d="M40 53V24q0-7 9-7t9 7v29Z" fill={CORAL} {...line} />
      <path d="M12 24h6M46 28h6" fill="none" {...thin} />
      <circle cx="24" cy="50" r="5" fill={CREAM} {...line} />
      <circle cx="40" cy="50" r="5" fill={CREAM} {...line} />
      <circle cx="32" cy="52" r="6" fill={CREAM} {...line} />
      <path d="M5 57h54" fill="none" {...line} />
    </>,
  ),
  historic: drawn(
    LAVENDER,
    <>
      <path d="M32 19V7M28 11h8" fill="none" {...line} />
      <path d="M18 54V30l14-11 14 11v24Z" fill={CREAM} {...line} />
      <rect x="8" y="26" width="11" height="28" rx="1" fill={CREAM} {...line} />
      <rect x="45" y="26" width="11" height="28" rx="1" fill={CREAM} {...line} />
      <path d="M6 26l7.5-11L21 26ZM43 26l7.5-11L58 26Z" fill={CORAL} {...line} />
      <path d="M26 54v-9a6 6 0 0 1 12 0v9Z" fill={CORAL} {...line} />
      <circle cx="32" cy="32" r="3.5" fill={YELLOW} {...thin} />
      <path d="M13.5 34v5M50.5 34v5" fill="none" {...thin} />
      <path d="M5 54h54" fill="none" {...line} />
    </>,
  ),
  pizza: drawn(
    CORAL,
    <>
      <path d="M11 22q21-10 42 0L32 57Z" fill={YELLOW} {...line} />
      <path d="M8 20q24-14 48 0l-3 6q-21-10-42 0Z" fill={CREAM} {...line} />
      <circle cx="25" cy="32" r="4" fill={CORAL} {...thin} />
      <circle cx="38" cy="31" r="4" fill={CORAL} {...thin} />
      <circle cx="32" cy="43" r="3.5" fill={CORAL} {...thin} />
      <path d={sparkle(10, 44, 5)} fill={CREAM} {...thin} />
    </>,
  ),
  burger: drawn(
    LAVENDER,
    <>
      <path d="M12 48h40v1q0 8-8 8H20q-8 0-8-8Z" fill={YELLOW} {...line} />
      <rect x="9" y="40" width="46" height="8" rx="4" fill={INK} {...thin} />
      <rect x="10" y="28" width="44" height="7" rx="3.5" fill={CORAL} {...line} />
      <path d="M9 35h46l-6 6-6-4-5 5-6-5-6 5-6-5-6 4Z" fill={CREAM} {...line} />
      <path d="M12 29q0-19 20-19t20 19Z" fill={YELLOW} {...line} />
      <path d="M23 20l2-1M32 16h2M41 21l-2-1M31 24h2" fill="none" {...thin} />
    </>,
  ),
  noodles: drawn(
    YELLOW,
    <>
      <path d="M36 27 55 8M42 28 60 14" fill="none" {...line} />
      <path d="M13 33q1-11 19-11t19 11Z" fill={CREAM} {...line} />
      <path d="M20 32q0-6 6-7M28 32q0-6 6-8M37 32q0-4 5-6" fill="none" {...thin} />
      <path d="M9 33h46q-2 21-23 21T9 33Z" fill={CORAL} {...line} />
      <path d="M24 54v4h16v-4" fill={LAVENDER} {...line} />
      <path d="M14 40q3 0 5 3 3-3 6 0 3-3 6 0 3-3 6 0 3-3 6 0 2-3 6-3" fill="none" {...thin} />
      <path d="M17 17q-4-4 0-8M26 15q-4-4 0-8" fill="none" {...thin} />
    </>,
  ),
  pot: drawn(
    CORAL,
    <>
      <path d="M14 36H7v7h7M50 36h7v7h-7" fill={CREAM} {...line} />
      <path d="M13 31h38v15q0 9-9 9H22q-9 0-9-9Z" fill={LAVENDER} {...line} />
      <path d="M10 31q1-11 22-11t22 11Z" fill={YELLOW} {...line} />
      <circle cx="32" cy="17" r="3.5" fill={CREAM} {...line} />
      <path d="M21 40v6q0 2 2 2" fill="none" {...thin} />
      <path d="M18 14q-4-4 0-8M46 14q-4-4 0-8" fill="none" {...thin} />
    </>,
  ),
  icecream: drawn(
    LAVENDER,
    <>
      <path d="M19 32 32 59l13-27Z" fill={YELLOW} {...line} />
      <path d="M26 34l10 16M38 34 28 50" fill="none" {...thin} />
      <circle cx="32" cy="17" r="9.5" fill={CORAL} {...line} />
      <circle cx="23" cy="28" r="9" fill={CREAM} {...line} />
      <circle cx="41" cy="28" r="9" fill={YELLOW} {...line} />
      <path d="M20 26v1M25 31v1M38 30v1M43 25v1M30 14v1M35 17v1" fill="none" {...thin} />
      <path d={sparkle(53, 12, 5)} fill={YELLOW} {...thin} />
    </>,
  ),
  sofa: drawn(
    LAVENDER,
    <>
      <path d="M13 52v5M51 52v5" fill="none" {...line} />
      <rect x="13" y="17" width="38" height="26" rx="8" fill={CORAL} {...line} />
      <path d="M32 18v18" fill="none" {...thin} />
      <rect x="16" y="36" width="32" height="14" rx="3" fill={CORAL} {...line} />
      <rect x="6" y="30" width="12" height="23" rx="6" fill={YELLOW} {...line} />
      <rect x="46" y="30" width="12" height="23" rx="6" fill={YELLOW} {...line} />
      <g transform="rotate(12 27 30)">
        <rect x="21" y="24" width="13" height="13" rx="3" fill={CREAM} {...thin} />
      </g>
      <path d={sparkle(53, 11, 5)} fill={YELLOW} {...thin} />
    </>,
  ),
  picnic: drawn(
    CORAL,
    <>
      <path d="M17 33V27a15 17 0 0 1 30 0v6" fill="none" {...line} />
      <path d="M11 33h42l-4 22H15Z" fill={YELLOW} {...line} />
      <path d="M15 45h34M24 35l2 20M40 35l-2 20" fill="none" {...thin} />
      <path d="M9 31h46v5l-7 7-8-7-8 8-8-8-8 7-7-7Z" fill={CREAM} {...line} />
      <path d={sparkle(10, 14, 5)} fill={YELLOW} {...thin} />
    </>,
  ),
  ticket: drawn(
    YELLOW,
    <>
      <g transform="rotate(-12 32 33)">
        <path d="M6 19h52v9a5 5 0 0 0 0 10v9H6v-9a5 5 0 0 0 0-10Z" fill={LAVENDER} {...line} />
        <path d="M43 22v22" fill="none" {...thin} strokeDasharray="1 5" />
        <path d={sparkle(25, 33, 10)} fill={CREAM} {...thin} />
      </g>
      <path d={sparkle(11, 11, 5)} fill={CREAM} {...thin} />
    </>,
  ),
  board: drawn(
    YELLOW,
    <>
      <path d="M6 47l26-9 26 9-26 11Z" fill={CREAM} {...line} />
      <path d="M19 42.5 45 52.5M45 42.5 19 52.5" fill="none" {...thin} />
      <path d="M13 47q7-7 6-21h8q-1 14 6 21Z" fill={CORAL} {...line} />
      <circle cx="23" cy="19" r="8" fill={CORAL} {...line} />
      <path d="M36 49q6-6 5-16h7q-1 10 5 16Z" fill={LAVENDER} {...line} />
      <circle cx="44.5" cy="27" r="7" fill={LAVENDER} {...line} />
    </>,
  ),
  dice: drawn(
    CORAL,
    <>
      <g transform="rotate(14 44 24)">
        <rect x="33" y="11" width="23" height="23" rx="5" fill={LAVENDER} {...line} />
        <path d="M40 18h0M49 27h0" fill="none" {...line} strokeWidth={5} />
      </g>
      <g transform="rotate(-10 25 40)">
        <rect x="9" y="24" width="31" height="31" rx="6" fill={CREAM} {...line} />
        <path
          d="M17 32h0M32 32h0M24.5 39.5h0M17 47h0M32 47h0"
          fill="none"
          {...line}
          strokeWidth={5.5}
        />
      </g>
    </>,
  ),
  cards: drawn(
    LAVENDER,
    <>
      <g transform="rotate(-16 24 36)">
        <rect x="10" y="13" width="26" height="38" rx="4" fill={YELLOW} {...line} />
        <path d={sparkle(18, 24, 6)} fill={CORAL} {...thin} />
      </g>
      <g transform="rotate(10 40 34)">
        <rect x="27" y="14" width="27" height="39" rx="4" fill={CREAM} {...line} />
        <path
          d="M40.5 42c-9-6-10-10-9-13 2-4 7-4 9 0 2-4 7-4 9 0 1 3 0 7-9 13Z"
          fill={CORAL}
          {...line}
        />
      </g>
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
