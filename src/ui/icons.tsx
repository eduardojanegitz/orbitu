import type { ReactNode } from 'react'

/** A estrela de quatro pontas da marca: logotipo, olhos e brilhos. */
export const sparkle = (cx: number, cy: number, h: number, w = h, k = 0.16) =>
  `M${cx} ${cy - h}Q${cx + w * k} ${cy - h * k} ${cx + w} ${cy}Q${cx + w * k} ${cy + h * k} ${cx} ${cy + h}Q${cx - w * k} ${cy + h * k} ${cx - w} ${cy}Q${cx - w * k} ${cy - h * k} ${cx} ${cy - h}Z`

const stroke = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 3,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const

const icon = (children: ReactNode, size = 24) => {
  const Icon = () => (
    <svg viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      {children}
    </svg>
  )
  return Icon
}

export const VoteNoIcon = icon(
  <path d="M7 8Q15 14 25 25M25 7Q17 15 7 25" {...stroke} strokeWidth={5.5} />,
  32,
)
export const VoteMaybeIcon = icon(
  <>
    <path d="M9 11C9 3 23 3 23 11C23 17 16 16 16 21" {...stroke} strokeWidth={5} />
    <circle cx="16" cy="28" r="3" fill="currentColor" />
  </>,
  32,
)
export const VoteLikeIcon = icon(
  <path
    d="M16 28C4 19 2 12 6 7C10 3 15 5 16 10C18 4 24 3 27 8C30 13 26 20 16 28Z"
    fill="currentColor"
  />,
  32,
)

export const PendingIcon = icon(<circle cx="12" cy="12" r="9" {...stroke} strokeDasharray="4 5" />)
export const PlannedIcon = icon(<path d="M4 6h16v14H4ZM4 11h16M8 3v4M16 3v4" {...stroke} />)
export const CompletedIcon = icon(
  <>
    <circle cx="12" cy="12" r="11" fill="currentColor" />
    <path d="M7 12.5l3.5 3.5L17 9" {...stroke} stroke="var(--color-bg)" />
  </>,
)
export const InactiveIcon = icon(<path d="M5 12h14" {...stroke} />)

/** Vazada ou cheia: o estilo de quem usa decide o preenchimento. */
export const FavoriteIcon = icon(
  <path
    d="M12 2.8l2.8 6 6.6.8-4.9 4.5 1.3 6.5L12 17.3l-5.8 3.3 1.3-6.5L2.6 9.6l6.6-.8Z"
    stroke="currentColor"
    strokeWidth={2.4}
    strokeLinejoin="round"
  />,
)

export const BackIcon = icon(<path d="M15 5l-7 7 7 7" {...stroke} />)
export const ForwardIcon = icon(<path d="M9 5l7 7-7 7" {...stroke} />)
export const SwitchIcon = icon(<path d="M4 8h15l-4-4M20 16H5l4 4" {...stroke} />)
export const SettingsIcon = icon(
  <>
    <path d="M3 7h9M18 7h3M3 17h3M12 17h9" {...stroke} />
    <circle cx="15" cy="7" r="3" {...stroke} />
    <circle cx="9" cy="17" r="3" {...stroke} />
  </>,
)
export const EndedIcon = icon(<circle cx="12" cy="12" r="9" {...stroke} strokeDasharray="4 5" />)
export const LearnIcon = icon(<path d="M3 5h7l2 2 2-2h7v14h-7l-2 2-2-2H3ZM12 7v14" {...stroke} />)

export const DiscoverIcon = icon(
  <>
    <path d="M8 2.5h13v14H8Z" {...stroke} />
    <path d="M3 8v13.5h12" {...stroke} />
  </>,
)
export const OursIcon = icon(<path d={sparkle(12, 12, 10.5)} fill="currentColor" />)
export const ChatIcon = icon(<path d="M4 5h16v11h-9l-5 4v-4H4Z" {...stroke} />)
export const MoreIcon = icon(<path d="M5 12h.01M12 12h.01M19 12h.01" {...stroke} strokeWidth={5} />)
export const YouIcon = icon(
  <>
    <circle cx="12" cy="7.5" r="4.5" {...stroke} />
    <path d="M3 21Q4 15 12 15T21 21" {...stroke} />
  </>,
)
