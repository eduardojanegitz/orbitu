import { sparkle } from '@app/ui/icons'
import { Sequence, useCurrentFrame } from 'remotion'
import { lerp, mola, respira, sorte } from '../pecas/anim'
import { Mascote } from '../pecas/Mascote'
import { COR, DISPLAY, texto, titulo } from '../pecas/tema'
import { Balao, Carta, Etiqueta, Fundo, Palavras } from '../pecas/ui'
import { Som } from '../Som'

const T = {
  stroke: COR.tinta,
  strokeWidth: 8,
  strokeLinejoin: 'round',
  strokeLinecap: 'round',
} as const

function Data() {
  const f = useCurrentFrame()
  const folha = mola(f, 12, { stiffness: 170, damping: 16 })
  const marca = lerp(f, [70, 92], [0, 1], (t) => 1 - (1 - t) ** 2)
  return (
    <Fundo cor={COR.amarelo}>
      <div
        style={{
          position: 'absolute',
          left: 230,
          top: 190,
          transform: `rotate(${-6 + respira(f, 0, 0.8)}deg) scale(${mola(f, 2, { stiffness: 180, damping: 15 })})`,
        }}
      >
        <Carta filme="mala" largura={500} />
      </div>
      <div
        style={{
          position: 'absolute',
          left: 930,
          top: 170,
          width: 760,
          transform: `translateY(${(1 - folha) * 900}px) rotate(2deg)`,
          background: COR.papel,
          border: `9px solid ${COR.tinta}`,
          borderRadius: 40,
          boxShadow: `11px 13px 0 ${COR.tinta}`,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            ...titulo(74),
            background: COR.coral,
            color: COR.tinta,
            borderBottom: `9px solid ${COR.tinta}`,
            padding: '22px 44px 30px',
          }}
        >
          Marquem o dia
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(7, 1fr)',
            padding: '26px 30px 34px',
            ...texto(40),
            color: COR.tinta,
            textAlign: 'center',
            rowGap: 12,
          }}
        >
          {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => (
            <span key={i} style={{ opacity: 0.55 }}>
              {d}
            </span>
          ))}
          {Array.from({ length: 28 }, (_, i) => (
            <span key={i} style={{ position: 'relative', padding: '10px 0' }}>
              {i + 1}
              {i === 13 && (
                <svg
                  viewBox="0 0 100 100"
                  style={{
                    position: 'absolute',
                    inset: '-16px 0',
                    width: '100%',
                    height: 'calc(100% + 32px)',
                    overflow: 'visible',
                  }}
                >
                  <path
                    d="M58 10C22 4 4 34 10 58C18 92 74 98 90 62C100 32 78 6 44 12"
                    fill="none"
                    stroke={COR.coral}
                    strokeWidth={marca ? 11 : 0}
                    strokeLinecap="round"
                    pathLength={1}
                    strokeDasharray={`${marca} 2`}
                  />
                </svg>
              )}
            </span>
          ))}
        </div>
      </div>
      <Etiqueta
        px={52}
        style={{
          position: 'absolute',
          left: 1300,
          top: 850,
          scale: `${mola(f, 100, { stiffness: 260, damping: 13 })}`,
        }}
      >
        sábado, às 20h
      </Etiqueta>
      <Som efeito="papel" em={12} volume={0.5} />
      <Som efeito="whoosh" em={68} volume={0.25} />
      <Som efeito="pop" em={100} volume={0.55} />
    </Fundo>
  )
}

const FATIAS = [
  ['Karaokê', 'em casa'],
  ['Pintar', 'juntos'],
  ['Truco', ''],
  ['Pizza', 'em casa'],
  ['Cabana', 'na sala'],
  ['Lámen', ''],
  ['Ilha', 'Grande'],
  ['Dominó', ''],
] as const
const CORES = [COR.amarelo, COR.creme, COR.lavanda, COR.coral]
const GIRO = [16, 126] as const

/** A roda do modo surpresa (src/ui/wheel.tsx), girada pelo quadro. Para em "Karaokê em casa". */
function Roleta() {
  const f = useCurrentFrame()
  const p = 1 - (1 - lerp(f, [...GIRO], [0, 1])) ** 3.2
  const graus = p * (360 * 4 - 22.5)
  const ponto = (g: number, r: number) =>
    `${Math.cos(((g - 90) * Math.PI) / 180) * r} ${Math.sin(((g - 90) * Math.PI) / 180) * r}`
  const saiu = mola(f, 130, { stiffness: 230, damping: 13 })
  return (
    <Fundo cor={COR.lavanda}>
      <svg
        viewBox="-190 -190 380 380"
        style={{
          position: 'absolute',
          left: 110,
          top: 70,
          width: 940,
          height: 940,
          overflow: 'visible',
        }}
      >
        <circle cx="6" cy="7" r="158" fill={COR.tinta} />
        <circle r="157" fill={COR.tinta} />
        <g transform={`rotate(${graus})`}>
          {FATIAS.map(([a, b], i) => (
            <g key={a}>
              <path
                d={`M0 0L${ponto(i * 45, 150)}A150 150 0 0 1 ${ponto(i * 45 + 45, 150)}Z`}
                fill={CORES[i % 4]}
                stroke={COR.tinta}
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              <text
                transform={`rotate(${i * 45 + 22.5})`}
                textAnchor="middle"
                fill={COR.tinta}
                style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 17 }}
              >
                <tspan x="0" y={b ? -116 : -106}>
                  {a}
                </tspan>
                <tspan x="0" y="-97">
                  {b}
                </tspan>
              </text>
            </g>
          ))}
        </g>
        <circle r="34" fill={COR.tinta} />
        <path d={sparkle(0, 0, 25, 18)} transform="rotate(14)" fill={COR.amarelo} />
        <path
          d="M-17 -176H17L0 -136Z"
          fill={COR.coral}
          stroke={COR.tinta}
          strokeWidth="4"
          strokeLinejoin="round"
        />
      </svg>
      <Palavras
        texto={'Ou deixem\na roleta\ndecidir.'}
        inicio={14}
        px={140}
        style={{ position: 'absolute', left: 1130, top: 180 }}
      />
      <div
        style={{
          position: 'absolute',
          left: 1130,
          top: 690,
          transform: `scale(${saiu}) rotate(-2deg)`,
          transformOrigin: '0 50%',
        }}
      >
        <div
          style={{
            ...titulo(72),
            color: COR.tinta,
            background: COR.amarelo,
            border: `8px solid ${COR.tinta}`,
            borderRadius: 34,
            padding: '26px 40px 36px',
            boxShadow: `9px 11px 0 ${COR.tinta}`,
          }}
        >
          Karaokê em casa!
        </div>
      </div>
      {[18, 21, 24, 27, 31, 35, 40, 46, 53, 62, 73, 88].map((em) => (
        <Som key={em} efeito="passa" em={em} volume={0.45} />
      ))}
      <Som efeito="plim" em={130} volume={0.5} />
    </Fundo>
  )
}

function Conversa() {
  const f = useCurrentFrame()
  return (
    <Fundo cor={COR.coral}>
      <Mascote
        tipo="planet"
        tamanho={470}
        poses={[
          [0, 'like'],
          [70, 'five'],
        ]}
        fase={1}
        style={{ position: 'absolute', left: 110, bottom: 60 }}
      />
      <Mascote
        tipo="star"
        tamanho={470}
        poses={[
          [0, 'wait'],
          [50, 'like'],
          [74, 'five'],
        ]}
        fase={2}
        style={{ position: 'absolute', right: 110, bottom: 60 }}
      />
      <div style={{ position: 'absolute', left: 330, top: 130 }}>
        <Balao lado="e" px={92} escala={mola(f, 4, { stiffness: 260, damping: 15 })}>
          Karaokê no sábado. Topa?
        </Balao>
      </div>
      <div style={{ position: 'absolute', right: 400, top: 400 }}>
        <Balao
          lado="d"
          px={130}
          cor={COR.amarelo}
          escala={mola(f, 52, { stiffness: 260, damping: 13 })}
        >
          Topo!
        </Balao>
      </div>
      <Som efeito="pop" em={4} volume={0.55} />
      <Som efeito="pop" em={52} volume={0.65} />
    </Fundo>
  )
}

const ESTRELAS = [
  [300, 330],
  [520, 210],
  [760, 300],
  [980, 170],
  [1210, 290],
  [1450, 190],
  [1620, 370],
] as const
/** O céu da dupla: cada match é uma estrela, e a nova sobe agora. */
function Ceu() {
  const f = useCurrentFrame()
  const sobe = lerp(f, [60, 122], [0, 1], (t) => 1 - (1 - t) ** 3)
  const [fx, fy] = ESTRELAS[6]
  const x = 960 + (fx - 960) * sobe
  const y = 860 + (fy - 860) * sobe - Math.sin(sobe * Math.PI) * 120
  const chegou = mola(f, 118, { stiffness: 220, damping: 9 })
  return (
    <Fundo cor={COR.noite}>
      <svg viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
        {Array.from({ length: 70 }, (_, i) => (
          <circle
            key={i}
            cx={sorte(i) * 1920}
            cy={sorte(i + 99) * 800}
            r={1.5 + sorte(i + 5) * 3}
            fill={COR.creme}
            opacity={0.25 + 0.35 * Math.abs(Math.sin(f / 30 + i))}
          />
        ))}
        <path
          d={`M${ESTRELAS.map((p) => p.join(' ')).join('L')}`}
          fill="none"
          stroke={COR.lavanda}
          strokeWidth="5"
          strokeDasharray="2 16"
          strokeLinecap="round"
          opacity={lerp(f, [128, 150], [0, 1])}
        />
        {ESTRELAS.slice(0, 6).map(([cx, cy], i) => {
          const m = mola(f, 4 + i * 7, { stiffness: 230, damping: 12 })
          return (
            <path
              key={cx}
              d={sparkle(0, 0, 46 + (i % 3) * 12, 34 + (i % 3) * 8)}
              transform={`translate(${cx} ${cy}) scale(${m}) rotate(${respira(f, i * 20, 6)})`}
              fill={[COR.amarelo, COR.coral, COR.lavanda][i % 3]}
            />
          )
        })}
        {f >= 60 && (
          <>
            <path
              d={sparkle(0, 0, 78, 56)}
              transform={`translate(${x} ${y}) scale(${0.7 + chegou * 0.45}) rotate(${(1 - sobe) * 300})`}
              fill={COR.amarelo}
            />
            <circle
              cx={fx}
              cy={fy}
              r={40 + lerp(f, [118, 150], [0, 130])}
              fill="none"
              stroke={COR.amarelo}
              strokeWidth="6"
              opacity={lerp(f, [118, 122, 150], [0, 0.9, 0])}
            />
          </>
        )}
        <path
          d="M0 1080V960Q960 800 1920 960V1080Z"
          fill={COR.noite2}
          stroke={COR.creme}
          strokeWidth="8"
        />
      </svg>
      <Mascote
        tipo="planet"
        tamanho={300}
        linha={COR.creme}
        fase={1}
        poses={[
          [0, 'wait'],
          [120, 'match'],
        ]}
        style={{ position: 'absolute', left: 640, bottom: 150 }}
      />
      <Mascote
        tipo="star"
        tamanho={300}
        linha={COR.creme}
        fase={2}
        poses={[
          [0, 'wait'],
          [124, 'match'],
        ]}
        style={{ position: 'absolute', left: 980, bottom: 150 }}
      />
      <Palavras
        texto="O céu de vocês"
        inicio={26}
        px={112}
        cor={COR.creme}
        style={{ position: 'absolute', left: 0, right: 0, top: 440, textAlign: 'center' }}
      />
      <Som efeito="whoosh" em={60} volume={0.35} />
      <Som efeito="plim" em={118} volume={0.6} />
    </Fundo>
  )
}

/** Cena 7: do match ao plano, em quatro quadros de gibi. */
export function Plano() {
  return (
    <>
      <Sequence durationInFrames={180} name="data">
        <Data />
      </Sequence>
      <Sequence from={180} durationInFrames={180} name="roleta">
        <Roleta />
      </Sequence>
      <Sequence from={360} durationInFrames={120} name="conversa">
        <Conversa />
      </Sequence>
      <Sequence from={480} name="céu">
        <Ceu />
      </Sequence>
    </>
  )
}
