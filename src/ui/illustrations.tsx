import { sparkle } from './icons'

const line = {
  stroke: 'var(--line)',
  strokeWidth: 5,
  strokeLinejoin: 'round',
  strokeLinecap: 'round',
} as const
const BEHIND =
  'M58 78C20 92 4 112 12 124C26 144 108 132 166 106C216 84 240 58 230 44C224 36 206 36 184 42'
const FRONT = 'M12 124C26 144 108 132 166 106C191 95 209.5 83 220.5 72'

/** Pontas retas na parte da frente, para a emenda com a de trás não aparecer. */
const Ring = ({ path, cap }: { path: string; cap: 'round' | 'butt' }) => (
  <>
    <path d={path} fill="none" {...line} strokeLinecap={cap} strokeWidth={19} />
    <path
      d={path}
      fill="none"
      stroke="var(--color-highlight)"
      strokeWidth={9}
      strokeLinecap={cap}
    />
  </>
)

/** Carta com um anel de planeta: o e-mail está a caminho. Decorativa. */
export const LetterInOrbit = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 244 170" aria-hidden="true">
    <Ring path={BEHIND} cap="round" />
    <g transform="rotate(-7 121 80)">
      <rect x="58" y="36" width="126" height="86" rx="12" fill="var(--color-vote-no)" {...line} />
      <g {...line} stroke="var(--color-on-vivid)">
        <path d="M63 45L121 88L179 45" fill="none" />
        <circle cx="121" cy="86" r="15" fill="var(--color-accent)" />
      </g>
    </g>
    <Ring path={FRONT} cap="butt" />
    <path d={sparkle(34, 40, 17)} fill="var(--color-companion)" {...line} strokeWidth={4} />
    <path d={sparkle(206, 146, 13)} fill="var(--color-accent)" {...line} strokeWidth={4} />
  </svg>
)

/** Dois mundos que se aproximam, para o painel lateral da conta no desktop. Decorativa. */
export const TwoWorlds = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 520 620" aria-hidden="true">
    <g fill="none" stroke="var(--color-on-vivid)" strokeWidth="5" strokeLinecap="round">
      <ellipse cx="210" cy="250" rx="196" ry="104" transform="rotate(-24 210 250)" />
      <ellipse cx="310" cy="380" rx="196" ry="104" transform="rotate(-24 310 380)" />
      <circle cx="210" cy="250" r="92" fill="var(--color-accent)" strokeWidth="7" />
      <circle cx="330" cy="382" r="66" fill="var(--color-highlight)" strokeWidth="7" />
      <path d="M150 214C166 190 190 178 214 178M286 366C292 350 304 340 318 337" strokeWidth="7" />
    </g>
    <g stroke="var(--color-on-vivid)" strokeWidth="5" strokeLinejoin="round">
      <path d={sparkle(440, 120, 34)} fill="var(--color-vote-no)" />
      <path d={sparkle(72, 520, 24)} fill="var(--color-vote-no)" />
    </g>
  </svg>
)

/** Dois votos virados para baixo, cada um no seu envelope. Decorativa. */
export const SealedVotes = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 264 170" aria-hidden="true">
    {[
      ['translate(18 34) rotate(-7 55 55)', 'var(--color-accent)'],
      ['translate(132 22) rotate(6 55 55)', 'var(--color-companion)'],
    ].map(([transform, fill]) => (
      <g key={transform} transform={transform}>
        <path
          d="M0 18Q0 8 10 8H102Q112 8 112 18V92Q112 102 102 102H10Q0 102 0 92Z"
          fill={fill}
          {...line}
        />
        <path d="M4 12L56 58L108 12" fill="none" {...line} />
        <circle cx="56" cy="56" r="18" fill="var(--color-highlight)" {...line} />
        <path d={sparkle(56, 56, 11, 8)} fill="var(--line)" />
      </g>
    ))}
  </svg>
)
