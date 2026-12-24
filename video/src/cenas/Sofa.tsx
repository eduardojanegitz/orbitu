import { sparkle } from '@app/ui/icons'
import { useCurrentFrame } from 'remotion'
import { lerp, mola, respira } from '../pecas/anim'
import { Comemora } from '../pecas/Comemora'
import type { Filme } from '../pecas/filmes'
import { Mascote, type Pose } from '../pecas/Mascote'
import { COR, DISPLAY } from '../pecas/tema'
import { Balao, Carta, Etiqueta, Fundo, Palavras } from '../pecas/ui'
import { Som } from '../Som'

const T = {
  stroke: COR.tinta,
  strokeWidth: 9,
  strokeLinejoin: 'round',
  strokeLinecap: 'round',
} as const

/** A sala da dupla, à noite: janela, relógio e o sofá com o controle no meio. */
function Sala({
  poses,
  horas,
  children,
}: {
  poses: [Pose[], Pose[]]
  horas: number
  children?: React.ReactNode
}) {
  const f = useCurrentFrame()
  return (
    <Fundo cor="#4A3D70">
      <svg viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        <rect y="880" width="1920" height="200" fill="#372C55" />
        <path d="M0 880H1920" {...T} />
        <g transform="translate(1440 90)">
          <rect width="300" height="330" rx="22" fill={COR.noite} {...T} />
          <circle cx="206" cy="100" r="42" fill={COR.amarelo} {...T} strokeWidth={7} />
          <path
            d={sparkle(76, 84, 20, 14)}
            fill={COR.creme}
            opacity={0.6 + 0.4 * Math.sin(f / 14)}
          />
          <path
            d={sparkle(100, 220, 14, 10)}
            fill={COR.creme}
            opacity={0.6 + 0.4 * Math.sin(f / 11 + 2)}
          />
          <path d="M150 0V330M0 165H300" {...T} />
        </g>
        <g transform="translate(330 220)">
          <circle r="104" fill={COR.papel} {...T} />
          {[0, 90, 180, 270].map((g) => (
            <path key={g} d="M0 -82V-66" {...T} transform={`rotate(${g})`} />
          ))}
          <path d="M0 0V-46" {...T} strokeWidth={13} transform={`rotate(${240 + horas * 30})`} />
          <path d="M0 0V-68" {...T} transform={`rotate(${horas * 360})`} />
          <circle r="9" fill={COR.coral} />
        </g>
        <ellipse cx="960" cy="1000" rx="800" ry="46" fill={COR.tinta} opacity=".35" />
        <path d="M430 940V1010M1490 940V1010" {...T} strokeWidth={26} />
        <rect x="380" y="500" width="1160" height="420" rx="90" fill={COR.coral} {...T} />
        <path d="M960 506V760" {...T} strokeWidth={6} />
      </svg>
      {([0, 1] as const).map((i) => (
        <Mascote
          key={i}
          tipo={i ? 'star' : 'planet'}
          fase={i + 1}
          tamanho={420}
          poses={poses[i]}
          style={{ position: 'absolute', top: 440, left: i ? 1030 : 470 }}
        />
      ))}
      <svg viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        <rect x="350" y="800" width="1220" height="150" rx="44" fill={COR.coral} {...T} />
        <path d="M960 806V944" {...T} strokeWidth={6} />
        <rect x="280" y="660" width="170" height="300" rx="76" fill={COR.amarelo} {...T} />
        <rect x="1470" y="660" width="170" height="300" rx="76" fill={COR.amarelo} {...T} />
        <g transform="translate(960 786) rotate(-14)">
          <rect x="-66" y="-24" width="132" height="48" rx="20" fill={COR.tinta} />
          <circle cx="-38" r="9" fill={COR.coral} />
          <path
            d="M-8 0H42"
            stroke={COR.creme}
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray="2 18"
          />
        </g>
      </svg>
      {children}
    </Fundo>
  )
}

/** O pensamento, com a mesma carta dentro. */
function Pensamento({ em, lado, filme }: { em: number; lado: 'e' | 'd'; filme: Filme }) {
  const f = useCurrentFrame()
  const m = mola(f, em, { stiffness: 190, damping: 15 })
  const x = lado === 'e' ? 520 : 1000
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: 26 + respira(f, lado === 'e' ? 0 : 30, 5),
        transform: `scale(${m})`,
        transformOrigin: lado === 'e' ? '35% 125%' : '65% 125%',
      }}
    >
      <svg viewBox="0 0 400 460" style={{ width: 400, overflow: 'visible' }}>
        {[
          [210, 432, 24],
          [lado === 'e' ? 180 : 226, 484, 15],
        ].map(([cx, cy, r]) => (
          <circle key={cy} cx={cx} cy={cy} r={r} fill={COR.papel} {...T} strokeWidth={7} />
        ))}
        <path
          d="M90 60C120 10 190 20 210 44C250 0 330 20 340 74C400 90 410 170 376 200C410 260 380 330 326 340C310 400 220 410 190 376C150 410 70 390 66 336C10 326 -6 250 28 206C-10 160 10 80 90 60Z"
          fill={COR.papel}
          {...T}
          strokeWidth={8}
        />
      </svg>
      <div style={{ position: 'absolute', left: 94, top: 66, rotate: '-3deg' }}>
        <Carta filme={filme} largura={212} />
      </div>
    </div>
  )
}

/** Cena 2: quarenta minutos depois. Os dois pensam no mesmo filme e ninguém fala. */
export function Problema() {
  const f = useCurrentFrame()
  const sono = 385
  const zzz = f > sono + 14
  return (
    <Sala
      horas={7.0 + lerp(f, [10, 190], [0, 0.66])}
      poses={[
        [
          [0, 'wait'],
          [90, 'maybe'],
          [200, 'idle'],
          [252, 'like'],
          [330, 'idle'],
          [sono, 'sleep'],
        ],
        [
          [0, 'maybe'],
          [70, 'idle'],
          [150, 'no'],
          [258, 'like'],
          [330, 'idle'],
          [sono + 8, 'sleep'],
        ],
      ]}
    >
      <div
        style={{ position: 'absolute', left: 560, top: 110, opacity: lerp(f, [212, 226], [1, 0]) }}
      >
        <Etiqueta
          px={74}
          style={{ scale: `${mola(f, 26, { stiffness: 230, damping: 15 })}`, borderRadius: 10 }}
        >
          40 minutos depois…
        </Etiqueta>
        <Palavras
          texto="Ninguém escolheu nada."
          inicio={112}
          px={76}
          cor={COR.creme}
          style={{ marginTop: 48 }}
        />
      </div>
      {f > 236 && f < sono + 30 && (
        <div style={{ opacity: lerp(f, [sono, sono + 16], [1, 0]) }}>
          <Pensamento em={242} lado="e" filme="mala" />
          <Pensamento em={256} lado="d" filme="mala" />
        </div>
      )}
      {zzz &&
        [0, 1].map((i) =>
          [0, 1, 2].map((n) => {
            const t = ((f - sono - 14 + n * 26 + i * 13) % 78) / 78
            return (
              <span
                key={`${i}${n}`}
                style={{
                  position: 'absolute',
                  left: (i ? 1330 : 790) + Math.sin(t * 7) * 18 + t * 60,
                  top: 470 - t * 250,
                  fontFamily: DISPLAY,
                  fontWeight: 800,
                  fontSize: 50 + t * 60,
                  color: COR.creme,
                  opacity: Math.sin(Math.min(1, t * 1.15) * Math.PI),
                }}
              >
                z
              </span>
            )
          }),
        )}
      {[14, 44, 74, 104, 134, 164].map((em, i) => (
        <Som key={em} efeito={i % 2 ? 'taque' : 'tique'} em={em} volume={0.5} />
      ))}
      <Som efeito="carimbo" em={26} volume={0.4} />
      <Som efeito="pop" em={242} volume={0.55} />
      <Som efeito="pop" em={256} volume={0.55} />
    </Sala>
  )
}

/** Cena 8: a mesma pergunta, e agora sai um match. */
export function Volta() {
  const f = useCurrentFrame()
  const mostra = (em: number) => mola(f, em, { stiffness: 230, damping: 24 })
  return (
    <Sala
      horas={7}
      poses={[
        [
          [0, 'idle'],
          [12, 'like'],
          [86, 'match'],
        ],
        [
          [0, 'idle'],
          [30, 'wait'],
          [90, 'match'],
        ],
      ]}
    >
      <div
        style={{ position: 'absolute', left: 560, top: 190, opacity: lerp(f, [80, 88], [1, 0]) }}
      >
        <Balao lado="e" px={84} escala={mola(f, 16, { stiffness: 260, damping: 15 })}>
          O que a gente vê hoje?
        </Balao>
      </div>
      {[0, 1].map((i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            top: 105,
            left: i ? 1110 : 550,
            transform: `translateY(${(1 - mostra(86 + i * 4)) * 420}px) scale(${mostra(86 + i * 4)}) rotate(${i ? 5 : -5}deg)`,
          }}
        >
          <Carta filme="elevador" largura={250} />
        </div>
      ))}
      <Som efeito="pop" em={16} volume={0.5} />
      <Som efeito="whoosh" em={84} volume={0.4} />
      <Comemora em={120} filme="elevador" />
    </Sala>
  )
}
