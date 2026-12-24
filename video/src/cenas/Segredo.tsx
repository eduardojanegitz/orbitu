import { sparkle, VoteLikeIcon } from '@app/ui/icons'
import { useCurrentFrame } from 'remotion'
import { lerp, mola } from '../pecas/anim'
import type { Filme } from '../pecas/filmes'
import { COR, texto } from '../pecas/tema'
import { Carta, Etiqueta, Fundo, Palavras } from '../pecas/ui'
import { Som } from '../Som'

const T = { stroke: COR.tinta, strokeWidth: 9, strokeLinejoin: 'round' } as const

/** A carta curtida entra no envelope, e ele fecha. */
function Envelope({ em, filme }: { em: number; filme: Filme }) {
  const f = useCurrentFrame()
  const entra = mola(f, em, { stiffness: 170, damping: 17 })
  const desce = lerp(f, [em + 26, em + 56], [0, 1], (t) => t * t * (3 - 2 * t))
  const fecha = lerp(f, [em + 58, em + 72], [1, -1])
  const selo = mola(f, em + 72, { stiffness: 260, damping: 13 })
  const aba = (
    <path
      d="M10 14L180 140L350 14Z"
      fill={fecha > 0 ? '#9C84DB' : COR.lavanda}
      {...T}
      transform={`translate(0 14) scale(1 ${-fecha}) translate(0 -14)`}
    />
  )
  return (
    <div
      style={{
        position: 'relative',
        width: 360,
        height: 250,
        transform: `translateY(${(1 - entra) * 700}px)`,
      }}
    >
      <svg viewBox="0 0 360 250" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <rect x="10" y="14" width="340" height="226" rx="12" fill="#9C84DB" {...T} />
        {fecha > 0 && aba}
      </svg>
      <div
        style={{
          position: 'absolute',
          left: 50,
          bottom: 14,
          width: 260,
          height: 700,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 15,
            bottom: 0,
            transform: `translateY(${-330 + desce * 520}px)`,
          }}
        >
          <Carta filme={filme} largura={220} />
          <div
            className="icones"
            style={{
              position: 'absolute',
              right: -16,
              top: -16,
              width: 66,
              height: 66,
              padding: 13,
              borderRadius: '50%',
              background: COR.coral,
              border: `5px solid ${COR.tinta}`,
            }}
          >
            <VoteLikeIcon />
          </div>
        </div>
      </div>
      <svg viewBox="0 0 360 250" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <path
          d="M10 26V228Q10 240 22 240H338Q350 240 350 228V26L180 150Z"
          fill={COR.lavanda}
          {...T}
        />
        {fecha <= 0 && aba}
        <g transform={`translate(180 128) scale(${selo})`}>
          <circle r="38" fill={COR.amarelo} {...T} strokeWidth={8} />
          <path d={sparkle(0, 0, 24, 17)} fill={COR.tinta} />
        </g>
      </svg>
    </div>
  )
}

/** Cena 5: calma, sem mascote nem piada. O voto sem match fica de um lado só. */
export function Segredo() {
  const f = useCurrentFrame()
  const linha = lerp(f, [210, 250], [0, 1])
  const lado = mola(f, 246, { stiffness: 150, damping: 18 })
  return (
    <Fundo cor={COR.creme}>
      <Palavras
        texto="E o que só você curtiu?"
        inicio={34}
        px={104}
        style={{ position: 'absolute', left: 120, right: 120, top: 84 }}
      />
      <Palavras
        texto="Fica com você."
        inicio={136}
        px={104}
        cor="#6B4FC0"
        style={{ position: 'absolute', left: 120, top: 196 }}
      />
      <div
        style={{
          position: 'absolute',
          left: 120,
          top: 620,
          display: 'flex',
          gap: 56,
          transformOrigin: '0 50%',
          scale: `${1.36 - lado * 0.56}`,
          translate: `0 ${-lado * 20}px`,
        }}
      >
        {(['planta', 'karaoke', 'despertador'] as const).map((filme, i) => (
          <Envelope key={filme} em={18 + i * 38} filme={filme} />
        ))}
      </div>
      <div
        style={{
          ...texto(38),
          position: 'absolute',
          left: 124,
          top: 860,
          color: COR.tinta,
          opacity: lado,
        }}
      >
        Do seu lado: tudo o que você votou.
      </div>
      <svg
        viewBox="0 0 20 700"
        style={{
          position: 'absolute',
          left: 1120,
          top: 360,
          width: 20,
          height: 640,
          overflow: 'visible',
        }}
      >
        <path
          d={`M10 0V${700 * linha}`}
          stroke={COR.tinta}
          strokeWidth={linha ? 9 : 0}
          strokeDasharray="4 26"
          strokeLinecap="round"
        />
      </svg>
      <div
        style={{
          position: 'absolute',
          left: 1290,
          top: 400,
          transform: `translateX(${(1 - lado) * 800}px)`,
        }}
      >
        <div style={{ position: 'relative', width: 360 }}>
          <Carta filme="mala" largura={360} />
          <Etiqueta px={34} style={{ position: 'absolute', right: -60, top: -22, rotate: '4deg' }}>
            Deu match!
          </Etiqueta>
        </div>
        <div style={{ ...texto(38), marginTop: 42, color: COR.tinta, width: 520 }}>
          Do outro lado: só o match.
        </div>
      </div>
      {[0, 1, 2].map((i) => (
        <Som key={i} efeito="papel" em={18 + i * 38 + 30} volume={0.45} />
      ))}
      {[0, 1, 2].map((i) => (
        <Som key={i} efeito="toque" em={18 + i * 38 + 74} volume={0.45} />
      ))}
      <Som efeito="whoosh" em={242} volume={0.25} />
    </Fundo>
  )
}
