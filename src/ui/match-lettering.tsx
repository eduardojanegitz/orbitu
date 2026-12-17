import { sparkle } from './icons'

const INK = 'var(--color-on-vivid)'
/** [largura, forma, recortes], na mesma gramática do logotipo. */
const GLYPH = {
  D: [182, 'M0 24L82 20A100 100 0 0 1 82 220L4 222Z', 'M56 82L74 80A40 40 0 0 1 74 160L56 160Z'],
  E: [
    146,
    'M0 20L146 24L140 222L4 218Z',
    'M147 84L62 86a7 7 0 0 0 0 14L147 98ZM147 142L62 144a7 7 0 0 0 0 14L147 156Z',
  ],
  U: [168, 'M0 24L168 18L166 138A83 83 0 0 1 2 140Z', 'M74 18L96 17L90 136a6 6 0 0 1 -12 0Z'],
  M: [
    224,
    'M0 222L4 20L66 18L112 88L158 20L220 22L224 220Z',
    'M66 224L74 120L84 224ZM140 224L150 120L158 224Z',
  ],
  A: [204, 'M0 222L62 20L140 18L204 220Z', `M86 224L102 172L118 224Z${sparkle(101, 108, 34, 20)}`],
  T: [
    156,
    'M0 24Q78 8 156 26L150 68C142 94 110 88 110 126L116 222L38 224L44 126C44 90 10 96 2 66Z',
    '',
  ],
  C: [
    196,
    'M0 120A100 102 0 0 1 178 60L178 180A100 102 0 0 1 0 120Z',
    'M92 104a16 16 0 0 0 0 32L180 148V92Z',
  ],
  H: [
    174,
    'M0 20L172 24L174 220L4 222Z',
    'M76 16H96L91 94a5 5 0 0 1 -10 0ZM76 226H96L91 150a5 5 0 0 0 -10 0Z',
  ],
  '!': [66, 'M0 22L66 16L50 146L16 148ZM33 160a30 30 0 1 0 .1 0Z', ''],
} as const satisfies Record<string, readonly [number, string, string]>
type Letter = keyof typeof GLYPH

const LINES: { word: Letter[]; x: number; y: number; fill: string; tilt: number[] }[] = [
  { word: ['D', 'E', 'U'], x: 292, y: 0, fill: 'var(--color-vote-no)', tilt: [-4, 3, -3] },
  {
    word: ['M', 'A', 'T', 'C', 'H', '!'],
    x: 0,
    y: 232,
    fill: 'var(--color-highlight)',
    tilt: [-3, 2, -2, 3, -2, 6],
  },
]

/** "Deu match!" desenhado. Cada letra tem a classe `glyph`, para cair uma a uma. */
export const MatchLettering = ({ label }: { label: string }) => (
  <svg className="shout" viewBox="-24 -10 1176 490" role="img" aria-label={label}>
    {LINES.map(({ word, x, y, fill, tilt }) =>
      word.map((letter, i) => {
        const [width, shape, cuts] = GLYPH[letter]
        const left = word.slice(0, i).reduce((sum, l) => sum + GLYPH[l][0] + 20, x)
        return (
          <g key={letter} transform={`translate(${left} ${y}) rotate(${tilt[i]} ${width / 2} 120)`}>
            <g className="glyph">
              <path
                d={shape}
                transform="translate(9 12)"
                fill={INK}
                stroke={INK}
                strokeWidth="22"
                strokeLinejoin="round"
              />
              <path
                d={shape}
                fill={fill}
                stroke={INK}
                strokeWidth="20"
                strokeLinejoin="round"
                paintOrder="stroke"
              />
              <path d={cuts} fill={INK} />
            </g>
          </g>
        )
      }),
    )}
  </svg>
)
