import { MatchLettering } from '@app/ui/match-lettering'
import { useLayoutEffect, useRef } from 'react'
import { AbsoluteFill, Sequence, useCurrentFrame } from 'remotion'
import { Som } from '../Som'
import { lerp, mola, sorte } from './anim'
import type { Filme } from './filmes'
import { Mascote } from './Mascote'
import { COR, useTela } from './tema'
import { Brilho, Carta } from './ui'

/** A queda das letras do app (match-celebration.tsx), quadro a quadro. */
const QUEDA = [
  [0, -1500, 0.8, 1.3],
  [0.5, 0, 1.22, 0.7],
  [0.7, -34, 0.93, 1.1],
  [0.88, 0, 1.05, 0.95],
  [1, 0, 1, 1],
] as const
const queda = (p: number) => {
  const de = [1, 2, 3].map((i) =>
    lerp(
      p,
      QUEDA.map((k) => k[0]),
      QUEDA.map((k) => k[i]!),
    ),
  )
  return `translateY(${de[0]}px) scale(${de[1]},${de[2]})`
}
const CORES = [COR.amarelo, COR.creme, COR.lavanda, COR.tinta]

function Grito() {
  const f = useCurrentFrame()
  const host = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const svg = host.current!.querySelector('svg')!
    svg.setAttribute('class', 'grito')
    host.current!.querySelectorAll<SVGElement>('.glyph').forEach((g, i) => {
      g.style.cssText = `transform-box:fill-box;transform-origin:50% 100%;transform:${queda((f - 4 - i * 3) / 36)}`
    })
  })
  return (
    <div ref={host}>
      <MatchLettering label="Deu match!" />
    </div>
  )
}

/** Raios e explosão: só no match, como no app. */
function Festa({ filme }: { filme: Filme }) {
  const f = useCurrentFrame()
  const { L, A, v } = useTela()
  const abre = lerp(f, [0, 24], [0, 1], (t) => 1 - (1 - t) ** 3)
  const carta = mola(f, 34, { stiffness: 210, damping: 13 })
  const m = v ? 420 : 430
  const poses = (['planet', 'star'] as const).map((tipo, i) => (
    <Mascote
      key={tipo}
      tipo={tipo}
      fase={i + 1}
      tamanho={m}
      poses={[
        [0, 'wait'],
        [40, 'match'],
        [130, 'five'],
        [190, 'match'],
      ]}
      style={{ position: 'absolute', bottom: v ? 150 : 40, [i ? 'right' : 'left']: v ? 60 : 190 }}
    />
  ))
  return (
    <AbsoluteFill style={{ clipPath: `circle(${abre * 75}% at 50% 50%)` }}>
      <AbsoluteFill
        style={{
          inset: '-60%',
          width: 'auto',
          height: 'auto',
          rotate: `${f * 0.12}deg`,
          background: `repeating-conic-gradient(from 4deg at 50% 50%, ${COR.coral} 0 9deg, #FF9179 9deg 18deg)`,
        }}
      />
      {Array.from({ length: 34 }, (_, i) => {
        const a = sorte(i) * Math.PI * 2
        const longe = 420 + sorte(i + 50) * (v ? 760 : 900)
        const t = lerp(f, [42, 130], [0, 1], (x) => 1 - (1 - x) ** 3)
        const some = lerp(f, [95, 150], [1, 0])
        return (
          <Brilho
            key={i}
            px={40 + sorte(i + 9) * 70}
            cor={CORES[i % 4]!}
            style={{
              left: L / 2 - 40 + Math.cos(a) * longe * t,
              top: A * 0.5 - 40 + Math.sin(a) * longe * t * (v ? 1.1 : 0.7) + t * t * 130,
              rotate: `${f * 3 * (sorte(i + 3) - 0.5)}deg`,
              scale: `${t > 0 ? some : 0}`,
            }}
          />
        )
      })}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: v ? 220 : 44,
          width: v ? 960 : 980,
          translate: '-50% 0',
        }}
      >
        <Grito />
      </div>
      {poses}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: v ? 740 : 512,
          translate: '-50% 0',
          transform: `scale(${carta}) rotate(${-3 - (1 - carta) * 40}deg)`,
        }}
      >
        <Carta filme={filme} largura={v ? 500 : 400} etiqueta="Vocês dois curtiram" />
      </div>
    </AbsoluteFill>
  )
}

export const Comemora = ({ em, filme }: { em: number; filme: Filme }) => (
  <Sequence from={em} name="match">
    <Festa filme={filme} />
    <Som efeito="carimbo" em={18} volume={0.6} />
    <Som efeito="coracao" em={36} volume={0.5} />
    <Som efeito="plim" em={60} volume={0.45} />
  </Sequence>
)
