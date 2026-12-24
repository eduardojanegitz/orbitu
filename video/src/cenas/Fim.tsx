import { Logo } from '@app/ui/logo'
import { useCurrentFrame } from 'remotion'
import { lerp, mola, sorte } from '../pecas/anim'
import { Mascote } from '../pecas/Mascote'
import { COR, texto, useTela } from '../pecas/tema'
import { Fundo, Palavras } from '../pecas/ui'
import { Som } from '../Som'

/** Cena 9: a marca, com Giro e Pisca em órbita, e o convite. */
export function Fim({ url, chamada }: { url: string; chamada: string }) {
  const f = useCurrentFrame()
  const { L, A, v } = useTela()
  const logo = mola(f, 4, { stiffness: 170, damping: 14 })
  const cx = L / 2
  const cy = v ? 620 : 350
  const [rx, ry] = v ? [360, 290] : [740, 165]
  const px = v ? 270 : 290
  const orbita = [0, 1].map((i) => {
    const a = f / 70 + i * Math.PI + 1.7
    const s = 0.86 + 0.14 * Math.sin(a)
    const entra = mola(f, 16 + i * 8, { stiffness: 120, damping: 14 })
    return {
      frente: Math.sin(a) > 0,
      node: (
        <Mascote
          key={i}
          tipo={i ? 'star' : 'planet'}
          fase={i + 1}
          tamanho={px}
          linha={COR.creme}
          poses={[
            [0, 'like'],
            [110, 'match'],
            [210, 'five'],
          ]}
          style={{
            position: 'absolute',
            left: cx - px / 2 + Math.cos(a) * rx,
            top: cy - px / 2 + Math.sin(a) * ry,
            scale: `${s * entra}`,
          }}
        />
      ),
    }
  })
  return (
    <Fundo cor={COR.tinta}>
      <svg viewBox={`0 0 ${L} ${A}`} style={{ position: 'absolute', inset: 0 }}>
        {Array.from({ length: 80 }, (_, i) => (
          <circle
            key={i}
            cx={sorte(i) * L}
            cy={sorte(i + 99) * A}
            r={1.5 + sorte(i + 5) * 3.5}
            fill={COR.creme}
            opacity={0.2 + 0.4 * Math.abs(Math.sin(f / 28 + i))}
          />
        ))}
        <ellipse
          cx={cx}
          cy={cy}
          rx={rx}
          ry={ry}
          fill="none"
          stroke={COR.lavanda}
          strokeWidth="5"
          strokeDasharray="3 20"
          strokeLinecap="round"
          opacity={0.8 * lerp(f, [10, 40], [0, 1])}
        />
      </svg>
      {orbita.filter((o) => !o.frente).map((o) => o.node)}
      <div
        style={{
          position: 'absolute',
          left: cx - (v ? 400 : 430),
          top: cy - (v ? 92 : 100),
          width: v ? 800 : 860,
          color: COR.creme,
          transform: `scale(${logo})`,
        }}
      >
        <Logo />
      </div>
      {orbita.filter((o) => o.frente).map((o) => o.node)}
      <Palavras
        texto={v ? chamada.replace('a sua', 'a\nsua') : chamada}
        inicio={v ? 70 : 96}
        passo={7}
        px={v ? 150 : 138}
        cor={COR.amarelo}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: v ? 1110 : 704,
          textAlign: 'center',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: v ? 1440 : 878,
          display: 'flex',
          justifyContent: 'center',
          opacity: lerp(f, [140, 158], [0, 1]),
          translate: `0 ${lerp(f, [140, 164], [30, 0])}px`,
        }}
      >
        <span
          style={{
            ...texto(v ? 48 : 46),
            color: COR.tinta,
            background: COR.creme,
            borderRadius: 99,
            padding: '14px 40px 18px',
          }}
        >
          {url}
        </span>
      </div>
      <Som efeito="pop" em={4} volume={0.6} />
      <Som efeito="plim" em={96} volume={0.35} />
    </Fundo>
  )
}
