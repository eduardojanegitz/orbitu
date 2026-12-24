import { useCurrentFrame } from 'remotion'
import { lerp, mola, sorte } from '../pecas/anim'
import { Mascote } from '../pecas/Mascote'
import { useTela } from '../pecas/tema'
import { Balao, Metades } from '../pecas/ui'
import { Som } from '../Som'
import { falas } from '../tempo'

const FRASES = [
  'Tanto faz.',
  'Escolhe você.',
  'Você que sabe.',
  'Qualquer coisa.',
  'Por mim, tudo bem.',
  'Pode ser.',
  'Decide aí.',
  'Não, você.',
  'O que você quiser.',
]

/** Cena 1: a conversa que todo mundo já teve. Os balões tomam a tela. */
export function TantoFaz() {
  const f = useCurrentFrame()
  const { L, A, v } = useTela()
  const [a, b, c, d] = falas(v).map((n) => n.inicio) as [number, number, number, number]
  const cheia = d + 62
  const px = v ? 74 : 88
  const grandes = [
    { em: a, t: 'O que a gente vê hoje?', lado: 'e', topo: v ? 200 : 64 },
    { em: b, t: 'Tanto faz.', lado: 'd', topo: v ? 420 : 216 },
    { em: c, t: 'Escolhe você.', lado: 'e', topo: v ? 640 : 368 },
    { em: d, t: 'Não, escolhe você.', lado: 'd', topo: v ? 860 : 520 },
  ] as const
  const aperto = lerp(f, [cheia, cheia + 60], [0, 1])
  const m = v ? 430 : 420
  const fala = (tipo: 'e' | 'd') => (tipo === 'e' ? [a, c] : [b, d])
  return (
    <Metades>
      {(['e', 'd'] as const).map((lado, i) => {
        const [um, dois] = fala(lado) as [number, number]
        return (
          <Mascote
            key={lado}
            tipo={i ? 'star' : 'planet'}
            fase={i + 1}
            tamanho={m}
            poses={[
              [0, 'idle'],
              [Math.max(1, um - 4), i ? 'maybe' : 'like'],
              [um + 60, 'idle'],
              [dois - 4, 'maybe'],
              [dois + 50, 'no'],
              [cheia + 6, 'oops'],
            ]}
            style={{
              position: 'absolute',
              bottom: v ? 170 : 20,
              [i ? 'right' : 'left']: v ? 40 : 130,
              transform: `scale(${1 + aperto * 0.12}, ${1 - aperto * 0.3})`,
              transformOrigin: '50% 100%',
            }}
          />
        )
      })}
      {grandes.map((g) => (
        <div
          key={g.t}
          style={{
            position: 'absolute',
            top: g.topo,
            [g.lado === 'e' ? 'left' : 'right']: v ? 60 : g.lado === 'e' ? 200 : 200,
          }}
        >
          <Balao lado={g.lado} px={px} escala={mola(f, g.em, { stiffness: 260, damping: 15 })}>
            {g.t}
          </Balao>
        </div>
      ))}
      {Array.from({ length: v ? 26 : 34 }, (_, i) => {
        const em = cheia + i * 2.4
        const s = mola(f, em, { stiffness: 300, damping: 16 })
        if (f < em) return null
        const lado = i % 2 ? 'd' : 'e'
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: ((i * 0.7549 + 0.1) % 1) * (L - 240) - 110,
              top: ((i * 0.5698 + 0.3 + sorte(i + 20) * 0.05) % 1) * (A - 40) - 30,
              rotate: `${(sorte(i + 7) - 0.5) * 14}deg`,
            }}
          >
            <Balao lado={lado} px={44 + sorte(i + 4) * 34} escala={s}>
              {FRASES[i % FRASES.length]}
            </Balao>
          </div>
        )
      })}
      {grandes.map((g) => (
        <Som key={g.t} efeito="pop" em={g.em} volume={0.5} />
      ))}
      {[0, 8, 16, 26, 36, 46, 58].map((n) => (
        <Som key={n} efeito="pop" em={cheia + n} volume={0.35} />
      ))}
    </Metades>
  )
}
