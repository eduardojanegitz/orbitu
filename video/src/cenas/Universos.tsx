import type { CoverName } from '@app/ui/cover-names'
import { UniverseCover } from '@app/ui/universe-cover'
import { Sequence, useCurrentFrame } from 'remotion'
import { mola, respira } from '../pecas/anim'
import { COR, texto, titulo, useTela } from '../pecas/tema'
import { Etiqueta, Fundo, Palavras } from '../pecas/ui'
import { Som } from '../Som'

const PASSO = 90
/** Filmes e séries, inventados. Os demais itens são das nossas listas. */
const UNIVERSOS: { nome: string; capa: CoverName; cor: string; itens: string[] }[] = [
  {
    nome: 'Filmes',
    capa: 'popcorn',
    cor: COR.lavanda,
    itens: ['A mala trocada', 'Entre dois andares', 'A planta imortal'],
  },
  {
    nome: 'Séries',
    capa: 'tv',
    cor: COR.coral,
    itens: ['Karaokê às três da manhã', 'O mistério da lasanha'],
  },
  {
    nome: 'Viagens',
    capa: 'beach',
    cor: COR.lavanda,
    itens: ['Jericoacoara', 'Ilha Grande', 'Fernando de Noronha'],
  },
  {
    nome: 'Comidas',
    capa: 'pizza',
    cor: COR.coral,
    itens: ['Pastel de feira', 'Lámen', 'Hambúrguer caseiro'],
  },
  {
    nome: 'Programas',
    capa: 'ticket',
    cor: COR.amarelo,
    itens: ['Karaokê em casa', 'Cabana de lençol na sala'],
  },
  { nome: 'Jogos', capa: 'dice', cor: COR.coral, itens: ['Truco', 'Dominó', 'Batalha naval'] },
]

const Item = ({ nome, em }: { nome: string; em: number }) => {
  const f = useCurrentFrame()
  const m = mola(f, em, { stiffness: 260, damping: 18 })
  return (
    <span
      style={{
        ...texto(44),
        color: COR.tinta,
        background: COR.papel,
        border: `6px solid ${COR.tinta}`,
        borderRadius: 24,
        padding: '10px 28px 13px',
        boxShadow: `5px 7px 0 ${COR.tinta}`,
        transform: `translateX(${(1 - m) * -260}px)`,
        opacity: Math.min(1, m * 1.6),
        width: 'max-content',
      }}
    >
      {nome}
    </span>
  )
}

function Universo({ nome, capa, cor, itens }: (typeof UNIVERSOS)[number]) {
  const f = useCurrentFrame()
  const { v } = useTela()
  const m = mola(f, 0, { stiffness: 230, damping: 14 })
  const lado = v ? 860 : 860
  return (
    <Fundo cor={cor}>
      <div
        style={{
          position: 'absolute',
          ...(v ? { left: 110, top: 190 } : { right: 70, top: 110 }),
          width: lado,
          height: lado,
          transform: `scale(${0.7 + m * 0.3}) rotate(${(1 - m) * 14 + respira(f, 0, 1.2)}deg)`,
        }}
      >
        <UniverseCover name={capa} />
      </div>
      <div style={{ position: 'absolute', left: v ? 80 : 110, top: v ? 1110 : 230 }}>
        <Palavras texto={nome} inicio={-2} px={nome.length > 8 ? (v ? 172 : 166) : 216} />
        <div style={{ display: 'grid', gap: 24, marginTop: 54 }}>
          {itens.map((item, i) => (
            <Item key={item} nome={item} em={10 + i * 7} />
          ))}
        </div>
      </div>
      <Som efeito="pop" em={0} volume={0.55} />
    </Fundo>
  )
}

function DeVoces() {
  const f = useCurrentFrame()
  const m = mola(f, 0, { stiffness: 200, damping: 14 })
  return (
    <Fundo cor={COR.tinta}>
      <div
        style={{
          position: 'absolute',
          right: 60,
          top: 80,
          width: 880,
          height: 880,
          transform: `scale(${0.7 + m * 0.3}) rotate(${respira(f, 0, 4)}deg)`,
        }}
      >
        <UniverseCover name="star" />
      </div>
      <div style={{ position: 'absolute', left: 110, top: 150 }}>
        <Etiqueta px={44} style={{ scale: `${mola(f, 4)}` }}>
          Da órbita
        </Etiqueta>
        <div style={{ ...titulo(200), color: COR.creme, marginTop: 30 }}>
          <Palavras texto={'O universo\nde vocês'} inicio={2} px={176} cor={COR.creme} />
        </div>
        <div style={{ display: 'grid', gap: 24, marginTop: 54 }}>
          {['A pizzaria da esquina', 'Trilha de domingo', 'Aquele show'].map((item, i) => (
            <Item key={item} nome={item} em={40 + i * 18} />
          ))}
        </div>
      </div>
      <Som efeito="plim" em={0} volume={0.4} />
      {[40, 58, 76].map((em) => (
        <Som key={em} efeito="pop" em={em} volume={0.4} />
      ))}
    </Fundo>
  )
}

/** Cena 6: um universo por batida, e o último é o de vocês. */
export function Universos() {
  return (
    <>
      {UNIVERSOS.map((u, i) => (
        <Sequence key={u.nome} from={i * PASSO} durationInFrames={PASSO} name={u.nome}>
          <Universo {...u} />
        </Sequence>
      ))}
      <Sequence from={UNIVERSOS.length * PASSO} name="De vocês">
        <DeVoces />
      </Sequence>
    </>
  )
}
