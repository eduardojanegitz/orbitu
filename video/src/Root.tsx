import './estilo.css'
import { AbsoluteFill, Composition, Sequence } from 'remotion'
import { z } from 'zod'
import { Fim } from './cenas/Fim'
import { Marca } from './cenas/Marca'
import { Plano } from './cenas/Plano'
import { Segredo } from './cenas/Segredo'
import { Problema, Volta } from './cenas/Sofa'
import { TantoFaz } from './cenas/TantoFaz'
import { Universos } from './cenas/Universos'
import { Votar } from './cenas/Votar'
import { COR } from './pecas/tema'
import { Eclipse } from './pecas/ui'
import { TrilhaENarracao } from './Som'
import { CENAS, TOTAL, VERTICAL, type CenaId } from './tempo'

const schema = z.object({ url: z.string(), chamada: z.string() })
type Textos = z.infer<typeof schema>
/** O endereço e a chamada ficam só aqui: troque quando houver domínio. */
const TEXTOS: Textos = { url: 'orbitu-one.vercel.app', chamada: 'Chama a sua pessoa.' }

const CENA: Record<CenaId, React.FC<Textos>> = {
  tantofaz: TantoFaz,
  problema: Problema,
  marca: Marca,
  votar: Votar,
  segredo: Segredo,
  universos: Universos,
  plano: Plano,
  volta: Volta,
  fim: Fim,
}
/** A cor do planeta que atravessa a tela para entrar em cada cena. */
const PLANETA: Partial<Record<CenaId, string>> = {
  problema: COR.tinta,
  marca: COR.coral,
  votar: COR.creme,
  segredo: COR.lavanda,
  universos: COR.amarelo,
  plano: COR.creme,
  volta: COR.lavanda,
  fim: COR.amarelo,
}

function Video({ vertical, ...textos }: Textos & { vertical: boolean }) {
  const cenas = vertical ? VERTICAL.cenas : CENAS
  return (
    <AbsoluteFill style={{ background: COR.tinta }}>
      {cenas.map(({ id, inicio, duracao, corte = 0 }) => {
        const C = CENA[id]
        return (
          <Sequence key={id} from={inicio} durationInFrames={duracao} name={id}>
            {/* O corte em pé pode começar no meio da cena. */}
            <Sequence from={-corte}>
              <C {...textos} />
            </Sequence>
          </Sequence>
        )
      })}
      {cenas.map(
        ({ id, inicio }) => inicio > 0 && <Eclipse key={id} em={inicio} cor={PLANETA[id]!} />,
      )}
      <TrilhaENarracao vertical={vertical} />
    </AbsoluteFill>
  )
}

export function RemotionRoot() {
  return (
    <>
      <Composition
        id="Divulgacao"
        component={Video}
        schema={schema.extend({ vertical: z.boolean() })}
        defaultProps={{ ...TEXTOS, vertical: false }}
        durationInFrames={TOTAL}
        fps={60}
        width={1920}
        height={1080}
      />
      <Composition
        id="Vertical"
        component={Video}
        schema={schema.extend({ vertical: z.boolean() })}
        defaultProps={{ ...TEXTOS, vertical: true }}
        durationInFrames={VERTICAL.total}
        fps={60}
        width={1080}
        height={1920}
      />
    </>
  )
}
