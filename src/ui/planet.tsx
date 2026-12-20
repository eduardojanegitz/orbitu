import { useId, type CSSProperties, type ReactNode } from 'react'
import { sparkle } from './icons'
import type { Piece, PlanetLook } from './planet-names'

const INK = 'var(--color-on-vivid)'
const CREAM = 'var(--color-on-sky)'
const CORAL = 'var(--color-accent)'
const LAVENDER = 'var(--color-companion)'
const YELLOW = 'var(--color-highlight)'

/** Fundo e desenho da superfície. */
const PAINT: Record<PlanetLook['color'], [string, string]> = {
  coral: [CORAL, YELLOW],
  lavender: [LAVENDER, CREAM],
  yellow: [YELLOW, CORAL],
  cream: [CREAM, LAVENDER],
}
export const planetPaint = (color: PlanetLook['color']): CSSProperties => ({
  background: PAINT[color][0],
})

const BODY = 72
const round = (n: number) => Math.round(n * 10) / 10
const outline = { stroke: INK, strokeWidth: 3.5, strokeLinejoin: 'round' } as const

const SURFACE: Record<PlanetLook['surface'], (color: string) => ReactNode> = {
  plain: (color) => (
    <path
      d="M-58 -30Q-40 -60 -8 -64"
      fill="none"
      stroke={color}
      strokeWidth="9"
      strokeLinecap="round"
    />
  ),
  bands: (color) => (
    <g fill="none" stroke={color}>
      <path d="M-90 -34Q0 -12 90 -38" strokeWidth="13" />
      <path d="M-90 6Q0 30 90 2" strokeWidth="20" />
      <path d="M-90 46Q0 64 90 40" strokeWidth="9" />
    </g>
  ),
  craters: (color) => (
    <g fill={color} stroke={INK} strokeWidth="3">
      <circle cx="-30" cy="-28" r="17" />
      <circle cx="26" cy="20" r="23" />
      <circle cx="-38" cy="34" r="10" />
      <circle cx="30" cy="-44" r="9" />
    </g>
  ),
  islands: (color) => (
    <g fill={color} stroke={INK} strokeWidth="3" strokeLinejoin="round">
      <path d="M-86 -20C-60 -50 -40 -30 -22 -44S14 -34 -4 -14 -40 -2 -52 12 -90 14 -86 -20Z" />
      <path d="M14 34C20 10 46 22 60 4S98 20 80 44 8 66 14 34Z" />
    </g>
  ),
}

type HalfProps = { front: boolean }
type BandProps = HalfProps & { rx: number; ry: number; width: number; color: string }

/** Metade de um anel: a de trás é desenhada antes do planeta, e a da frente, depois. */
function Band({ rx, ry, width, front, color }: BandProps) {
  const d = `M${-rx} 0A${rx} ${ry} 0 0 ${front ? 0 : 1} ${rx} 0`
  return (
    <>
      <path d={d} fill="none" stroke={INK} strokeWidth={width + 7} />
      {/* A ponta redonda cobre a emenda entre as duas metades. */}
      <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" />
    </>
  )
}

const ROCKS = Array.from({ length: 9 }, (_, i) => {
  const angle = (i / 9) * Math.PI * 2 + 0.2
  const [x, y, r] = [Math.cos(angle) * 128, Math.sin(angle) * 40, i % 3 ? 11 : 15]
  const points = [
    [-1, 0.2],
    [-0.5, -0.8],
    [0.5, -0.9],
    [1, 0],
    [0.4, 0.8],
    [-0.5, 0.8],
  ]
  return {
    front: y > 0,
    color: i % 2 ? CREAM : LAVENDER,
    points: points.map(([dx, dy]) => `${round(x + r * dx!)},${round(y + r * dy!)}`).join(' '),
  }
})

const Crown = ({ front }: HalfProps) => (
  <g transform="rotate(14)" stroke={INK} strokeWidth="3" strokeLinejoin="round">
    {ROCKS.filter((rock) => rock.front === front).map(({ points, color }) => (
      <polygon key={points} points={points} fill={color} />
    ))}
  </g>
)

/** A cintura do planeta: uma destas peças por vez. */
const BELT: Partial<Record<Piece, (props: HalfProps) => ReactNode>> = {
  ring: ({ front }) => (
    <g transform="rotate(-16)">
      <Band rx={116} ry={28} width={10} front={front} color={CREAM} />
    </g>
  ),
  double: ({ front }) => (
    <g transform="rotate(-16)">
      <Band rx={130} ry={34} width={6} front={front} color={YELLOW} />
      <Band rx={106} ry={25} width={9} front={front} color={CREAM} />
    </g>
  ),
  crown: Crown,
}

const DUST = [
  [-118, -70, 12],
  [-92, -108, 7],
  [-134, -30, 6],
  [126, 44, 12],
  [100, 86, 7],
  [134, 8, 6],
  [-104, 88, 9],
  [52, -128, 8],
] as const

const SEAL = Array.from({ length: 20 }, (_, i) => {
  const angle = (i / 20) * Math.PI * 2
  const r = i % 2 ? 19 : 24
  return `${round(Math.cos(angle) * r)},${round(Math.sin(angle) * r)}`
}).join(' ')

const dust = (
  <g fill={YELLOW} stroke={INK} strokeWidth="2">
    {DUST.map(([x, y, h]) => (
      <path key={x} d={sparkle(x, y, h, h * 0.78, 0.2)} />
    ))}
  </g>
)
const flag = (
  <>
    <path d="M-14 -66L-22 -124" stroke={INK} strokeWidth="9" strokeLinecap="round" />
    <path d="M-14 -66L-22 -124" stroke={CREAM} strokeWidth="3.5" strokeLinecap="round" />
    <path d="M-22 -124L24 -118L8 -105L26 -90L-18 -94Z" fill={YELLOW} {...outline} />
  </>
)
const moon = (
  <>
    <circle cx="92" cy="-82" r="20" fill={CREAM} {...outline} />
    <circle cx="86" cy="-87" r="5" fill={LAVENDER} />
    <circle cx="98" cy="-76" r="3.5" fill={LAVENDER} />
  </>
)
const comet = (
  <g transform="translate(-96 -76) rotate(38)">
    <path d="M0 -13Q-34 -10 -62 -2L-40 1L-66 8L-34 9Q-16 14 0 13Z" fill={CREAM} {...outline} />
    <circle r="15" fill={CORAL} {...outline} />
  </g>
)
const seal = (
  <g transform="translate(62 66)">
    <polygon points={SEAL} fill={YELLOW} {...outline} />
    <path
      d="M-9 0L-2 7L10 -7"
      fill="none"
      stroke={INK}
      strokeWidth="4.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </g>
)

type PlanetProps = PlanetLook & {
  pieces?: readonly Piece[]
  /** Contorno do corpo. Sobre o céu escuro, o creme. */
  edge?: string
}

/** O planeta da pessoa, centrado em 0 0, dentro de um SVG. Sem rosto: não é o mascote. */
export function Planet({ surface, color, pieces = [], edge = INK }: PlanetProps) {
  const id = useId()
  const [fill, mark] = PAINT[color]
  const has = (piece: Piece) => pieces.includes(piece)
  const Belt = BELT[pieces.find((piece) => BELT[piece])!]
  return (
    <>
      {has('dust') && dust}
      {has('flag') && flag}
      {Belt && <Belt front={false} />}
      <clipPath id={id}>
        <circle r={BODY} />
      </clipPath>
      <circle r={BODY} fill={fill} />
      <g clipPath={`url(#${id})`}>{SURFACE[surface](mark)}</g>
      <circle r={BODY} fill="none" stroke={edge} strokeWidth="3.5" />
      {Belt && <Belt front />}
      {has('moon') && moon}
      {has('comet') && comet}
      {has('seal') && seal}
    </>
  )
}

/** Cada peça sozinha, ampliada para a figurinha. */
const ALONE: Record<Piece, ReactNode> = {
  ring: (
    <g transform="rotate(-16) scale(.95)">
      <Band rx={100} ry={30} width={12} front={false} color={CREAM} />
      <Band rx={100} ry={30} width={12} front color={CREAM} />
    </g>
  ),
  double: (
    <g transform="rotate(-16) scale(.9)">
      <Band rx={112} ry={36} width={8} front={false} color={YELLOW} />
      <Band rx={78} ry={20} width={9} front={false} color={CREAM} />
      <Band rx={78} ry={20} width={9} front color={CREAM} />
      <Band rx={112} ry={36} width={8} front color={YELLOW} />
    </g>
  ),
  crown: (
    <g transform="scale(.82)">
      <Crown front={false} />
      <Crown front />
    </g>
  ),
  moon: <g transform="scale(2.9) translate(-92 82)">{moon}</g>,
  flag: <g transform="scale(1.8) translate(0 96)">{flag}</g>,
  comet: <g transform="scale(1.7) translate(114 90)">{comet}</g>,
  seal: <g transform="scale(2.8) translate(-62 -66)">{seal}</g>,
  dust: (
    <g stroke={INK} strokeWidth="4">
      <path d={sparkle(-22, 8, 62, 48, 0.2)} fill={YELLOW} />
      <path d={sparkle(50, -44, 36, 28, 0.2)} fill={YELLOW} />
      <path d={sparkle(54, 48, 26, 20, 0.2)} fill={CREAM} />
    </g>
  ),
}

export const PieceArt = ({ piece }: { piece: Piece }) => (
  <svg viewBox="-115 -115 230 230" aria-hidden="true">
    {ALONE[piece]}
  </svg>
)

const RAYS = Array.from({ length: 14 }, (_, i) => {
  const angle = (i / 14) * Math.PI * 2
  const at = (a: number) => `${round(Math.cos(a) * 114)} ${round(Math.sin(a) * 114)}`
  return `M0 0L${at(angle)}L${at(angle + 0.2)}Z`
}).join('')

/** A peça recém-conquistada, com os raios da comemoração. */
export const PieceBurst = ({ piece }: { piece: Piece }) => (
  <svg viewBox="-115 -115 230 230" aria-hidden="true">
    <path d={RAYS} fill={YELLOW} />
    <circle r="86" fill={LAVENDER} stroke={INK} strokeWidth="5" />
    <g transform="scale(.66)">{ALONE[piece]}</g>
  </svg>
)
