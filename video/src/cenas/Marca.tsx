import { Logo } from '@app/ui/logo'
import { sparkle } from '@app/ui/icons'
import { useCurrentFrame } from 'remotion'
import { mola, respira } from '../pecas/anim'
import { COR } from '../pecas/tema'
import { Fundo, Palavras } from '../pecas/ui'
import { Som } from '../Som'

/** Os dois mundos do símbolo (docs/brand/simbolo), separados por `longe` pixels do desenho. */
export function Simbolo({ px, longe, estrela }: { px: number; longe: number; estrela: number }) {
  const e = { cx: 35 - longe, cy: 55, r: 29 }
  const d = { cx: 64 + longe, cy: 45, r: 26 }
  const traco = { fill: 'none', stroke: COR.tinta, strokeWidth: 5 }
  return (
    <svg
      viewBox="0 0 100 100"
      style={{ width: px, height: px, overflow: 'visible', display: 'block' }}
    >
      <clipPath id="lente">
        <circle {...e} />
      </clipPath>
      <circle {...e} fill={COR.coral} />
      <circle {...d} fill={COR.lavanda} />
      <circle {...d} fill={COR.creme} clipPath="url(#lente)" />
      <circle {...e} {...traco} />
      <circle {...d} {...traco} />
      <path
        d={sparkle(0, 0, 14, 9)}
        transform={`translate(50.5 49.6) rotate(${14 + (1 - estrela) * 180}) scale(${estrela})`}
        fill={COR.tinta}
      />
    </svg>
  )
}

/** Cena 3: dois mundos se encontram, e o letreiro sai de trás. */
export function Marca() {
  const f = useCurrentFrame()
  const chega = mola(f, 8, { stiffness: 90, damping: 11 })
  const abre = mola(f, 66, { stiffness: 150, damping: 18 })
  return (
    <Fundo cor={COR.amarelo}>
      <div style={{ position: 'absolute', left: 960, top: 380 }}>
        <div
          style={{
            position: 'absolute',
            left: -210 - abre * 560,
            top: -210 + abre * 32 + respira(f, 0, 3),
            scale: `${1 - abre * 0.22}`,
          }}
        >
          <Simbolo
            px={420}
            longe={Math.max(-5, (1 - chega) * 190)}
            estrela={mola(f, 38, { stiffness: 200, damping: 12 })}
          />
        </div>
        <div
          style={{
            position: 'absolute',
            left: -420,
            top: -108,
            opacity: abre > 0.03 ? 1 : 0,
            width: 1240,
            clipPath: `inset(-20% ${(1 - abre) * 100}% -20% -4%)`,
            color: COR.tinta,
          }}
        >
          <div style={{ width: 1080, marginLeft: 60, translate: `${(1 - abre) * -160}px 0` }}>
            <Logo />
          </div>
        </div>
      </div>
      <Palavras
        texto={'Dois mundos.\nInfinitas descobertas.'}
        inicio={138}
        passo={9}
        px={104}
        style={{ position: 'absolute', left: 0, right: 0, top: 670, textAlign: 'center' }}
      />
      <Som efeito="whoosh" em={6} volume={0.45} />
      <Som efeito="plim" em={34} volume={0.5} />
      <Som efeito="whoosh" em={62} volume={0.35} />
      {[138, 156, 174].map((em) => (
        <Som key={em} efeito="toque" em={em} volume={0.3} />
      ))}
    </Fundo>
  )
}
