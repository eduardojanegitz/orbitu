import { Audio } from '@remotion/media'
import { interpolate, Sequence, staticFile } from 'remotion'
import { falas, TOTAL, VERTICAL } from './tempo'

export type Efeito =
  | 'pop'
  | 'whoosh'
  | 'toque'
  | 'tique'
  | 'taque'
  | 'plim'
  | 'coracao'
  | 'carimbo'
  | 'passa'
  | 'papel'

/** Efeito num quadro da cena em que está. */
export function Som({ efeito, em, volume = 0.6 }: { efeito: Efeito; em: number; volume?: number }) {
  return (
    <Sequence from={em} durationInFrames={78} layout="none" name={`som: ${efeito}`}>
      <Audio src={staticFile(`audio/sfx-${efeito}.wav`)} volume={volume} />
    </Sequence>
  )
}

const preso = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

/** Trilha e narração. A trilha abaixa sozinha enquanto a voz fala. */
export function TrilhaENarracao({ vertical }: { vertical: boolean }) {
  const lista = falas(vertical)
  const total = vertical ? VERTICAL.total : TOTAL
  const falando = (f: number) =>
    Math.max(
      0,
      ...lista.map((n) =>
        interpolate(f, [n.inicio - 10, n.inicio, n.fim, n.fim + 16], [0, 1, 1, 0], preso),
      ),
    )
  return (
    <>
      <Audio
        src={staticFile(`audio/trilha${vertical ? '-vertical' : ''}.wav`)}
        volume={(f) =>
          0.6 * (1 - 0.55 * falando(f)) * interpolate(f, [total - 50, total], [1, 0], preso)
        }
      />
      {lista.map((n) => (
        <Sequence
          key={n.id}
          from={n.inicio}
          durationInFrames={n.fim - n.inicio + 30}
          layout="none"
          name={`voz: ${n.texto}`}
        >
          <Audio src={staticFile(`voz/${n.id}.mp3`)} volume={1} />
        </Sequence>
      ))}
    </>
  )
}
