'use client'

import { useEffect, useRef } from 'react'
import { sparkle } from './icons'
import { isStill } from './motion'
import { cue } from './sound'

const COLORS = [
  'var(--color-highlight)',
  'var(--color-vote-no)',
  'var(--color-companion)',
  'var(--color-accent)',
]
/** Antes do primeiro giro, a roda não sabe nada: só brilhos. */
const BLANK = Array.from({ length: 8 }, () => null)
const TURNS = 5
const DURATION = 3200
const R = 150

const at = (degrees: number, radius: number) => {
  const angle = ((degrees - 90) * Math.PI) / 180
  // Arredondado: servidor e navegador precisam desenhar exatamente o mesmo.
  return `${(Math.cos(angle) * radius).toFixed(2)} ${(Math.sin(angle) * radius).toFixed(2)}`
}
/** A última fatia encosta na primeira: com 5 nomes, repetiria a cor dela. */
const colorOf = (index: number, count: number) =>
  COLORS[
    index === count - 1 && index % COLORS.length === 0 && index > 0 ? 2 : index % COLORS.length
  ]

/** Freia como uma roda de verdade: rápido no começo, devagar no fim. */
const ease = (t: number) => 1 - (1 - t) ** 3.2

type WheelProps = {
  /** Duas linhas curtas por fatia, em ordem. */
  slices?: readonly (readonly [string, string])[]
  /** A fatia já sorteada. A roda para nela, e nunca escolhe nada. */
  winner?: number
  spinning?: boolean
  /** A fatia que passa pelo ponteiro. */
  onPass?: (index: number) => void
  onEnd?: () => void
}

/** Decoração: o resultado está sempre em texto ao lado. */
export function Wheel({ slices, winner = 0, spinning, onPass, onEnd }: WheelProps) {
  const wheel = useRef<SVGGElement>(null)
  const calls = useRef({ onPass, onEnd })
  useEffect(() => {
    calls.current = { onPass, onEnd }
  })
  const list = slices ?? BLANK
  const count = list.length
  const size = 360 / count

  useEffect(() => {
    const turn = (degrees: number) => {
      wheel.current!.style.transform = `rotate(${degrees}deg)`
    }
    const stop = 360 * (TURNS + 1) - (winner + 0.5) * size
    if (!spinning) return turn(slices ? stop : 0)
    const end = () => {
      cue('spun')
      calls.current.onEnd?.()
    }
    if (isStill()) {
      turn(stop)
      return end()
    }
    let frame = 0
    let passing = -1
    let start: number | undefined
    const step = (now: number) => {
      start ??= now
      const t = Math.min(1, (now - start) / DURATION)
      const angle = stop * ease(t)
      turn(angle)
      const index = Math.floor((360 - (angle % 360)) / size) % count
      if (index !== passing) {
        cue('pass')
        calls.current.onPass?.((passing = index))
      }
      if (t < 1) frame = requestAnimationFrame(step)
      else end()
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [spinning, slices, winner, size, count])

  return (
    <svg className="wheel" viewBox="-166 -178 340 352" aria-hidden="true">
      <circle cx="6" cy="7" r={R + 6} fill="var(--color-shade)" />
      <circle r={R + 6} fill="var(--color-line)" />
      <g ref={wheel}>
        {list.map((slice, index) => {
          const from = index * size
          const middle = from + size / 2
          const fill = colorOf(index, count)
          return (
            <g key={index}>
              {count === 1 ? (
                <circle r={R} fill={fill} />
              ) : (
                <path
                  d={`M0 0L${at(from, R)}A${R} ${R} 0 ${size > 180 ? 1 : 0} 1 ${at(from + size, R)}Z`}
                  fill={fill}
                  stroke="var(--color-on-vivid)"
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                />
              )}
              <g transform={`rotate(${middle.toFixed(2)})`}>
                {slice ? (
                  <text textAnchor="middle" fill="var(--color-on-vivid)">
                    <tspan x="0" y="-112">
                      {slice[0]}
                    </tspan>
                    <tspan x="0" y="-90">
                      {slice[1]}
                    </tspan>
                  </text>
                ) : (
                  <path d={sparkle(0, -102, 22, 16)} fill="var(--color-on-vivid)" />
                )}
              </g>
            </g>
          )
        })}
      </g>
      <circle r="34" fill="var(--color-on-vivid)" />
      <path d={sparkle(0, 0, 25, 18)} transform="rotate(14)" fill="var(--color-highlight)" />
      <path
        d="M-17 -172H17L0 -134Z"
        fill="var(--color-accent)"
        stroke="var(--color-line)"
        strokeWidth="4"
        strokeLinejoin="round"
      />
    </svg>
  )
}
