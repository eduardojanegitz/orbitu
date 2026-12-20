'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState } from 'react'
import { sparkle } from '@/ui/icons'
import { Mascot } from '@/ui/mascots/mascot'
import { isStill } from '@/ui/motion'
import { cue } from '@/ui/sound'

const LEFT = { cx: 115, cy: 97, r: 69.6 }
const RIGHT = { cx: 184.6, cy: 73, r: 62.4 }
const line = { fill: 'none', stroke: 'var(--color-on-vivid)', strokeWidth: 12 }
/** Segurar o símbolo por este tempo, ou apertar Enter, separa e junta os mundos de novo. */
const HOLD_MS = 600

/**
 * Os dois mundos se aproximam com a rolagem e formam o símbolo. O CSS move; sem suporte, ou com
 * movimento reduzido, o encontro já aparece pronto.
 */
export function Meeting() {
  const t = useTranslations('home')
  const middle = useRef<HTMLElement>(null)
  const symbol = useRef<HTMLButtonElement>(null)
  const hold = useRef<ReturnType<typeof setTimeout>>(undefined)
  const again = () => {
    cue('meet')
    if (isStill()) return
    const options = { duration: 1100, easing: 'cubic-bezier(.3,1.4,.5,1)' }
    for (const [side, away] of [
      ['left', '-70px'],
      ['right', '70px'],
    ] as const)
      symbol
        .current!.querySelector(`.meeting-${side}`)!
        .animate({ translate: ['0', away, '0'] }, options)
  }
  const [met, setMet] = useState(false)
  useEffect(() => {
    // A dupla só comemora quando o meio do desenho passa do meio da tela, junto com a interseção.
    const observer = new IntersectionObserver(
      ([entry]) => setMet(entry!.isIntersecting || entry!.boundingClientRect.top < 0),
      { rootMargin: '0px 0px -50% 0px' },
    )
    observer.observe(middle.current!)
    return () => observer.disconnect()
  }, [])
  return (
    <div className="meeting relative">
      <i ref={middle} className="absolute top-1/2 size-px" />
      <Mascot kind="planet" className="meeting-left" pose={met ? 'five' : 'wait'} />
      {/* Surpresa escondida (ADR 0034): segurar com o dedo, ou Enter e espaço pelo teclado. */}
      <button
        ref={symbol}
        type="button"
        className="meeting-symbol"
        aria-label={t('meeting')}
        onPointerDown={() => (hold.current = setTimeout(again, HOLD_MS))}
        onPointerUp={() => clearTimeout(hold.current)}
        onPointerLeave={() => clearTimeout(hold.current)}
        onContextMenu={(event) => event.preventDefault()}
        onClick={(event) => event.detail === 0 && again()}
      >
        <svg viewBox="30 0 232 180" aria-hidden="true">
          <clipPath id="meeting-lens">
            <circle {...LEFT} />
          </clipPath>
          <g className="meeting-left">
            <circle {...LEFT} fill="var(--color-accent)" />
            <circle {...LEFT} {...line} />
          </g>
          <g className="meeting-right">
            <circle {...RIGHT} fill="var(--color-companion)" />
            <circle {...RIGHT} {...line} />
          </g>
          <g className="meeting-lens">
            <circle {...RIGHT} fill="var(--color-vote-no)" clipPath="url(#meeting-lens)" />
            <circle {...LEFT} {...line} />
            <circle {...RIGHT} {...line} />
            <path
              d={sparkle(152, 84, 33, 21)}
              transform="rotate(14 152 84)"
              fill="var(--color-on-vivid)"
            />
          </g>
        </svg>
      </button>
      <Mascot kind="star" className="meeting-right" pose={met ? 'five' : 'wait'} />
    </div>
  )
}
