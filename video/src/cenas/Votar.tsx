import { useCurrentFrame } from 'remotion'
import { lerp, mola, tremor } from '../pecas/anim'
import { Comemora } from '../pecas/Comemora'
import type { Filme } from '../pecas/filmes'
import { Mascote } from '../pecas/Mascote'
import { COR, useTela } from '../pecas/tema'
import { Botoes, Carta, Celular, Metades, Palavras, type Voto } from '../pecas/ui'
import { Som } from '../Som'

/** As batidas dos votos, junto com "Não. Talvez. Curti!", e a do toque que dá match. */
const BATIDAS = [240, 300, 360, 590] as const
const MATCH = 600
/** Cada pessoa tem a sua ordem, como no app, e vota diferente até a última carta. */
const LADOS: { cartas: Filme[]; votos: Voto[] }[] = [
  { cartas: ['lasanha', 'planta', 'karaoke', 'mala'], votos: ['no', 'maybe', 'like', 'like'] },
  {
    cartas: ['elevador', 'despertador', 'lasanha', 'mala'],
    votos: ['like', 'no', 'maybe', 'like'],
  },
]
const SAIDA: Record<Voto, [x: number, y: number, giro: number]> = {
  no: [-560, 60, -24],
  maybe: [0, -760, 5],
  like: [560, 60, 24],
}
const POSE = { no: 'no', maybe: 'maybe', like: 'like' } as const

function Baralho({ lado, largura }: { lado: 0 | 1; largura: number }) {
  const f = useCurrentFrame()
  const { cartas, votos } = LADOS[lado]!
  const u = largura / 440
  const suspense = lerp(f, [440, 560], [0, 1])
  return (
    <>
      {cartas
        .map((filme, i) => {
          const em = BATIDAS[i]! + lado * 5
          const atual = BATIDAS.filter((b) => f >= b + lado * 5).length
          if (i < atual - 1 || i > atual + 1) return null
          const vai = i === 3 ? 0 : lerp(f, [em, em + 24], [0, 1], (t) => t * t)
          const [x, y, giro] = SAIDA[votos[i]!]
          const frente =
            i === 0
              ? 1
              : lerp(f, [BATIDAS[i - 1]! + lado * 5, BATIDAS[i - 1]! + lado * 5 + 16], [0, 1])
          const inclina = i === 3 ? suspense * (5 + Math.sin(f / 7 + lado) * 2.5) : 0
          return (
            <div
              key={filme}
              style={{
                position: 'absolute',
                zIndex: 4 - i,
                left: 34 * u,
                top: 150 * u,
                transform: `translate(${x * vai * u + inclina * 3}px, ${y * vai * u + (1 - frente) * 20 * u}px) rotate(${giro * vai + inclina + (1 - frente) * 4}deg) scale(${0.94 + frente * 0.06})`,
              }}
            >
              <Carta filme={filme} largura={340 * u} />
            </div>
          )
        })
        .reverse()}
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 44 * u, zIndex: 9 }}>
        <Botoes
          px={88 * u}
          aperta={(voto) =>
            Math.max(
              ...BATIDAS.map((b, i) =>
                votos[i] === voto
                  ? lerp(f, [b + lado * 5 - 9, b + lado * 5, b + lado * 5 + 12], [0, 1, 0])
                  : 0,
              ),
            )
          }
        />
      </div>
    </>
  )
}

/** Cena 4: cada um no seu celular, até os dois curtirem a mesma carta. */
export function Votar() {
  const f = useCurrentFrame()
  const { L, v } = useTela()
  const largura = v ? 480 : 480
  const m = v ? 400 : 390
  const balanca = tremor(f, 575, 10, 30)
  return (
    <Metades>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: `translate(${balanca.x}px, ${balanca.y}px)`,
        }}
      >
        {([0, 1] as const).map((lado) => {
          const entra = mola(f, 14 + lado * 8, { stiffness: 130, damping: 15 })
          const x = v ? (lado ? 570 : 30) : lado ? L / 2 + 60 : L / 2 - 60 - largura
          const { votos } = LADOS[lado]!
          return (
            <div key={lado}>
              <Mascote
                tipo={lado ? 'star' : 'planet'}
                fase={lado + 1}
                tamanho={m}
                poses={[
                  [0, 'idle'],
                  ...BATIDAS.slice(0, 3).map(
                    (b, i) =>
                      [b + lado * 5 - 4, POSE[votos[i]!]] as [number, 'no' | 'maybe' | 'like'],
                  ),
                  [430, 'wait'],
                  [586 + lado * 5, 'like'],
                ]}
                style={{
                  position: 'absolute',
                  bottom: v ? 60 : 60,
                  left: v ? (lado ? 610 : 70) : lado ? L - m - 30 : 30,
                  transform: `translateY(${(1 - entra) * 500}px)`,
                }}
              />
              <Celular
                largura={largura}
                style={{
                  position: 'absolute',
                  left: x,
                  top: v ? 470 : 94,
                  transform: `translateY(${(1 - entra) * 1200}px) rotate(${(lado ? 2 : -2) * (1 - lerp(f, [440, 560], [0, 1]))}deg)`,
                }}
              >
                <Baralho lado={lado} largura={largura} />
              </Celular>
            </div>
          )
        })}
      </div>
      {v && (
        <div
          style={{
            position: 'absolute',
            left: 40,
            right: 40,
            top: 170,
            textAlign: 'center',
            background: COR.papel,
            border: `8px solid ${COR.tinta}`,
            borderRadius: 44,
            padding: '26px 20px 34px',
            boxShadow: `9px 11px 0 ${COR.tinta}`,
          }}
        >
          {f < 430 ? (
            <Palavras texto={'Cada um vota\nno seu celular.'} inicio={244} px={88} />
          ) : (
            <Palavras texto={'E quando os dois\ncurtem o mesmo…'} inicio={440} px={88} />
          )}
        </div>
      )}
      {BATIDAS.map((b) => (
        <Som key={b} efeito="toque" em={b} volume={0.6} />
      ))}
      {BATIDAS.slice(0, 3).map((b) => (
        <Som key={b} efeito="papel" em={b + 4} volume={0.5} />
      ))}
      <Som efeito="whoosh" em={12} volume={0.35} />
      <Comemora em={MATCH} filme="mala" />
    </Metades>
  )
}
