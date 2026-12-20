import { sparkle } from './icons'
import { Planet } from './planet'
import type { PlanetLook } from './planet-names'

const INK = 'var(--color-on-sky)'

export type StarState = 'pending' | 'planned' | 'completed' | 'inactive'

/** A estrela de um match. O estado está na forma, e não só na cor. */
export function Star({
  state,
  x = 0,
  y = 0,
  size = 17,
}: {
  state: StarState
  x?: number
  y?: number
  size?: number
}) {
  const shape = sparkle(x, y, size, size * 0.78, 0.2)
  if (state === 'inactive')
    return (
      <path
        d={shape}
        fill="none"
        stroke={INK}
        strokeWidth="2.5"
        strokeDasharray="4 4"
        opacity=".75"
      />
    )
  return (
    <>
      {state === 'completed' && (
        <circle
          cx={x}
          cy={y}
          r={size * 1.15}
          fill="var(--color-accent)"
          stroke={INK}
          strokeWidth="3"
        />
      )}
      <path
        d={state === 'completed' ? sparkle(x, y, size * 0.85, size * 0.66, 0.2) : shape}
        fill="var(--color-highlight)"
      />
      {state === 'planned' && (
        <ellipse
          cx={x}
          cy={y}
          rx={size * 1.25}
          ry={size * 0.5}
          transform={`rotate(-20 ${x} ${y})`}
          fill="none"
          stroke={INK}
          strokeWidth="3"
        />
      )}
    </>
  )
}

type SkyChartProps = {
  width: number
  height: number
  stars: readonly { id: string; x: number; y: number; size: number; state: StarState }[]
  lines: readonly (readonly number[])[]
  /** Poeira ao fundo: x, y e raio. */
  dust: readonly (readonly [number, number, number])[]
  planets: readonly PlanetLook[]
}

/** Um ao lado do outro no horizonte, com tamanhos diferentes. */
export const PLACES = [
  [-34, 0, 0.9],
  [46, 8, 0.74],
] as const

/** A prancha do almanaque. Decoração: nomes e estados ficam nos botões por cima. */
export function SkyChart({ width, height, stars, lines, dust, planets }: SkyChartProps) {
  let ruler = ''
  for (let i = 1; i * 25 < width; i++) {
    const tick = i % 2 ? 7 : 12
    ruler += `M${i * 25} 0v${tick}M${i * 25} ${height}v-${tick}`
  }
  for (let i = 1; i * 25 < height; i++) {
    const tick = i % 2 ? 7 : 12
    ruler += `M0 ${i * 25}h${tick}M${width} ${i * 25}h-${tick}`
  }
  const ground = height + 20
  const rings = Array.from({ length: Math.ceil(height / 110) }, (_, i) => 150 + i * 110)
  return (
    <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <path d={ruler} stroke={INK} strokeWidth="2" opacity=".55" />
      <g fill="none" stroke={INK} strokeWidth="1.5" opacity=".2">
        {rings.map((r) => (
          <circle key={r} cx={width / 2} cy={ground} r={r} />
        ))}
      </g>
      <g fill={INK} opacity=".6">
        {dust.map(([cx, cy, r], i) => (
          <circle key={i} cx={cx} cy={cy} r={r} />
        ))}
      </g>
      {/* Os dois planetas da dupla: só superfície e cor, nunca as peças. */}
      {PLACES.map(
        ([x, y, scale], i) =>
          planets[i] && (
            <g key={x} transform={`translate(${width / 2 + x} ${ground + y}) scale(${scale})`}>
              <Planet {...planets[i]} edge={INK} />
            </g>
          ),
      )}
      <path
        d={sparkle(width / 2 + 11, height - 16, 10, 8)}
        fill="var(--color-highlight)"
        stroke="var(--color-sky)"
        strokeWidth="5"
        paintOrder="stroke"
      />
      <g stroke="var(--color-companion)" strokeWidth="2.5" strokeLinecap="round">
        {lines.map(([x1, y1, x2, y2]) => (
          <path key={`${x1} ${y1} ${x2} ${y2}`} d={`M${x1} ${y1}L${x2} ${y2}`} />
        ))}
      </g>
      {stars.map(({ id, ...star }) => (
        <Star key={id} {...star} />
      ))}
    </svg>
  )
}
