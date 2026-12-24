import { sparkle, SwitchIcon, VoteLikeIcon, VoteMaybeIcon, VoteNoIcon } from '@app/ui/icons'
import type { CSSProperties, ReactNode } from 'react'
import { AbsoluteFill, Easing, useCurrentFrame } from 'remotion'
import { lerp, mola } from './anim'
import { FILMES, type Filme } from './filmes'
import { COR, texto, titulo, useTela } from './tema'

export const Fundo = ({ cor, children }: { cor: string; children?: ReactNode }) => (
  <AbsoluteFill style={{ background: cor }}>{children}</AbsoluteFill>
)

/** As duas metades: Giro na lavanda, Pisca no coral. `abre` afasta a divisória no match. */
export function Metades({ children }: { children?: ReactNode }) {
  return (
    <AbsoluteFill style={{ background: COR.coral }}>
      <div
        style={{
          position: 'absolute',
          inset: '0 50% 0 0',
          background: COR.lavanda,
          borderRight: `10px solid ${COR.tinta}`,
        }}
      />
      {children}
    </AbsoluteFill>
  )
}

/** Título que entra palavra por palavra. */
export function Palavras({
  texto: t,
  inicio,
  px,
  cor = COR.tinta,
  passo = 4,
  style,
}: {
  texto: string
  inicio: number
  px: number
  cor?: string
  passo?: number
  style?: CSSProperties
}) {
  const f = useCurrentFrame()
  return (
    <div style={{ ...titulo(px), color: cor, ...style }}>
      {t.split('\n').map((linha, n, todas) => {
        const antes = todas.slice(0, n).join(' ').split(' ').filter(Boolean).length
        return (
          <div key={n}>
            {linha.split(' ').map((p, i) => {
              const m = mola(f, inicio + (antes + i) * passo, { stiffness: 240, damping: 17 })
              return (
                <span
                  key={i}
                  style={{
                    display: 'inline-block',
                    whiteSpace: 'pre',
                    opacity: Math.min(1, m * 2),
                    transform: `translateY(${(1 - m) * px * 0.7}px) rotate(${(1 - m) * 6}deg)`,
                  }}
                >
                  {p + (i < linha.split(' ').length - 1 ? ' ' : '')}
                </span>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}

/** Balão de fala, com o bico para o lado de quem fala. */
export function Balao({
  children,
  lado,
  px = 64,
  escala = 1,
  cor = COR.papel,
  style,
}: {
  children: ReactNode
  lado: 'e' | 'd'
  px?: number
  escala?: number
  cor?: string
  style?: CSSProperties
}) {
  return (
    <div
      style={{
        position: 'relative',
        width: 'max-content',
        transform: `scale(${escala})`,
        transformOrigin: lado === 'e' ? '12% 110%' : '88% 110%',
        ...style,
      }}
    >
      <div
        style={{
          ...titulo(px),
          letterSpacing: '-0.03em',
          color: COR.tinta,
          background: cor,
          border: `7px solid ${COR.tinta}`,
          borderRadius: px * 0.75,
          padding: `${px * 0.38}px ${px * 0.62}px ${px * 0.46}px`,
          boxShadow: `7px 9px 0 ${COR.tinta}`,
        }}
      >
        {children}
      </div>
      <svg
        viewBox="0 0 60 50"
        style={{
          position: 'absolute',
          bottom: -px * 0.52,
          [lado === 'e' ? 'left' : 'right']: px * 0.9,
          width: px * 0.8,
          overflow: 'visible',
          transform: lado === 'd' ? 'scaleX(-1)' : undefined,
        }}
      >
        <path
          d="M8 -2 L4 42 L48 -2"
          fill={cor}
          stroke={COR.tinta}
          strokeWidth="9"
          strokeLinejoin="round"
        />
        <path d="M2 -9 H54 V-3 H2Z" fill={cor} />
      </svg>
    </div>
  )
}

/** Etiqueta amarela do app, torta de propósito. */
export const Etiqueta = ({
  children,
  px = 30,
  cor = COR.amarelo,
  style,
}: {
  children: ReactNode
  px?: number
  cor?: string
  style?: CSSProperties
}) => (
  <span
    style={{
      ...texto(px),
      display: 'inline-block',
      color: COR.tinta,
      background: cor,
      border: `${px * 0.15}px solid ${COR.tinta}`,
      borderRadius: px * 0.4,
      padding: `${px * 0.18}px ${px * 0.55}px`,
      rotate: '-2deg',
      whiteSpace: 'nowrap',
      ...style,
    }}
  >
    {children}
  </span>
)

/** A carta do baralho, com a ilustração inventada do app. */
export function Carta({
  filme,
  largura,
  etiqueta = 'Filme',
  style,
}: {
  filme: Filme
  largura: number
  etiqueta?: string
  style?: CSSProperties
}) {
  const u = largura / 360
  const { titulo: nome, arte } = FILMES[filme]
  return (
    <div
      style={{
        width: largura,
        height: largura * 1.24,
        borderRadius: 30 * u,
        border: `${6 * u}px solid ${COR.tinta}`,
        background: COR.papel,
        overflow: 'hidden',
        boxShadow: `${7 * u}px ${9 * u}px 0 ${COR.tinta}`,
        ...style,
      }}
    >
      <div
        className="arte"
        style={{ height: '64%', borderBottom: `${6 * u}px solid ${COR.tinta}` }}
        dangerouslySetInnerHTML={{ __html: arte }}
      />
      <div style={{ padding: `0 ${20 * u}px` }}>
        <Etiqueta px={19 * u} style={{ marginTop: -20 * u, position: 'relative' }}>
          {etiqueta}
        </Etiqueta>
        <div style={{ ...titulo(36 * u), color: COR.tinta, marginTop: 9 * u }}>{nome}</div>
      </div>
    </div>
  )
}

const VOTOS = [
  ['no', COR.creme, VoteNoIcon],
  ['maybe', COR.amarelo, VoteMaybeIcon],
  ['like', COR.coral, VoteLikeIcon],
] as const
export type Voto = 'no' | 'maybe' | 'like'

/** Os três botões. `aperta` diz qual está sendo tocado, de 0 a 1. */
export function Botoes({ px, aperta }: { px: number; aperta: (v: Voto) => number }) {
  return (
    <div className="icones" style={{ display: 'flex', justifyContent: 'center', gap: px * 0.3 }}>
      {VOTOS.map(([voto, cor, Icone]) => {
        const a = aperta(voto)
        return (
          <div key={voto} style={{ position: 'relative', width: px, height: px }}>
            <div
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: '50%',
                border: `${px * 0.06}px solid ${COR.tinta}`,
                background: cor,
                color: COR.tinta,
                display: 'grid',
                placeItems: 'center',
                padding: px * 0.23,
                boxShadow: `${px * 0.05 * (1 - a)}px ${px * 0.08 * (1 - a)}px 0 ${COR.tinta}`,
                transform: `translate(${a * px * 0.05}px, ${a * px * 0.08}px) scale(${1 - a * 0.1})`,
              }}
            >
              <Icone />
            </div>
            <div
              style={{
                position: 'absolute',
                inset: -px * 0.22,
                borderRadius: '50%',
                border: `${px * 0.09}px solid ${COR.tinta}`,
                opacity: a * 0.55,
                scale: `${1.25 - a * 0.25}`,
              }}
            />
          </div>
        )
      })}
    </div>
  )
}

/** O celular, com o nome do universo no alto, como em Descobrir. */
export function Celular({
  largura,
  universo = 'Filmes',
  children,
  style,
}: {
  largura: number
  universo?: string
  children?: ReactNode
  style?: CSSProperties
}) {
  const u = largura / 440
  return (
    <div
      style={{
        position: 'relative',
        width: largura,
        height: largura * 1.86,
        borderRadius: 66 * u,
        border: `${15 * u}px solid ${COR.tinta}`,
        background: COR.creme,
        boxShadow: `${12 * u}px ${15 * u}px 0 ${COR.tinta}`,
        overflow: 'hidden',
        ...style,
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: 14 * u,
          left: '50%',
          width: 116 * u,
          height: 26 * u,
          marginLeft: -58 * u,
          borderRadius: 20 * u,
          background: COR.tinta,
        }}
      />
      <div
        className="icones"
        style={{
          position: 'absolute',
          top: 60 * u,
          left: 26 * u,
          display: 'flex',
          alignItems: 'center',
          gap: 14 * u,
          ...texto(26 * u),
          color: COR.tinta,
          background: COR.papel,
          border: `${4 * u}px solid ${COR.tinta}`,
          borderRadius: 99,
          padding: `${8 * u}px ${20 * u}px`,
        }}
      >
        {universo}
        <span style={{ width: 26 * u, height: 26 * u, display: 'block' }}>
          <SwitchIcon />
        </span>
      </div>
      {children}
    </div>
  )
}

export const Brilho = ({ px, cor, style }: { px: number; cor: string; style?: CSSProperties }) => (
  <svg
    viewBox="0 0 100 100"
    style={{ position: 'absolute', width: px, height: px, overflow: 'visible', ...style }}
  >
    <path d={sparkle(50, 50, 48, 34)} fill={cor} />
  </svg>
)

/** Corte entre cenas: um planeta atravessa a tela e leva a cena com ele. O corte fica no meio. */
export function Eclipse({ em, cor }: { em: number; cor: string }) {
  const f = useCurrentFrame()
  const { L, A } = useTela()
  const p = lerp(f, [em - 17, em + 17], [0, 1], Easing.inOut(Easing.quad))
  if (p <= 0 || p >= 1) return null
  const d = Math.hypot(L, A) * 1.25
  return (
    <div
      style={{
        position: 'absolute',
        width: d,
        height: d,
        top: A / 2 - d / 2,
        left: -d - 40 + p * (L + d + 80),
        borderRadius: '50%',
        background: cor,
        border: `14px solid ${COR.tinta}`,
      }}
    />
  )
}
