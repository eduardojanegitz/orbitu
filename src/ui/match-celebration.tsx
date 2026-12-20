'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Button } from './button'
import { cx } from './cx'
import { sparkle } from './icons'
import { Mascot } from './mascots/mascot'
import type { MascotPose } from './mascots/rig'
import { MatchLettering } from './match-lettering'
import { isStill } from './motion'
import { cue } from './sound'

const FALL = [
  { transform: 'translateY(-1500px) scale(.8,1.3)', easing: 'cubic-bezier(.5,0,.9,.6)' },
  { transform: 'translateY(0) scale(1.22,.7)', offset: 0.5, easing: 'ease-out' },
  { transform: 'translateY(-34px) scale(.93,1.1)', offset: 0.7, easing: 'ease-in' },
  { transform: 'translateY(0) scale(1.05,.95)', offset: 0.88 },
  { transform: 'none' },
]
const POSES: [at: number, pose: MascotPose][] = [
  [900, 'match'],
  [2300, 'five'],
  [3500, 'match'],
  [5200, 'like'],
]
const SPARKS = 26
const COLORS = [
  'var(--color-highlight)',
  'var(--color-vote-no)',
  'var(--color-companion)',
  'var(--color-accent)',
]
const SVG = 'http://www.w3.org/2000/svg'

/** Brilhos que se espalham e somem. Decoração pura: nada se perde sem eles. */
function sparks(box: HTMLElement) {
  const reach = Math.max(innerWidth, innerHeight) * 0.42
  for (let i = 0; i < SPARKS; i++) {
    const angle = (i / SPARKS) * Math.PI * 2 + Math.random() * 0.3
    const radius = 220 + Math.random() * reach
    const size = 0.5 + Math.random() * 1.1
    const bit = document.createElementNS(SVG, 'svg')
    bit.setAttribute('viewBox', '-20 -20 40 40')
    bit.setAttribute('class', 'spark')
    bit.setAttribute('aria-hidden', 'true')
    const path = document.createElementNS(SVG, 'path')
    path.setAttribute('d', sparkle(0, 0, 16))
    path.style.fill = COLORS[i % COLORS.length]!
    bit.append(path)
    box.append(bit)
    const [x, y] = [Math.cos(angle) * radius, Math.sin(angle) * radius]
    bit.animate(
      [
        { transform: 'scale(0)' },
        {
          transform: `translate(${x}px,${y}px) rotate(${200 * size}deg) scale(${size})`,
          offset: 0.6,
          easing: 'ease-in',
        },
        {
          transform: `translate(${x * 1.1}px,${y + 160}px) rotate(${340 * size}deg) scale(0)`,
        },
      ],
      { duration: 1500 + Math.random() * 900, easing: 'cubic-bezier(.1,.8,.3,1)' },
    ).onfinish = () => bit.remove()
  }
}

type MatchCelebrationProps = {
  art: ReactNode
  title: string
  tag?: ReactNode
  action: string
  /** Imagem em 16:9, inteira. Em tela estreita, o card ocupa a largura e a dupla fica embaixo. */
  wide?: boolean
  /** Depois do botão, que assim recebe o foco ao abrir. */
  after?: ReactNode
  onClose: () => void
  children: ReactNode
}

/** A comemoração em tela cheia. Aparece ao ser montada; Esc e o botão fazem o mesmo. */
export function MatchCelebration(props: MatchCelebrationProps) {
  const t = useTranslations('voting')
  const dialog = useRef<HTMLDialogElement>(null)
  const boom = useRef<HTMLDivElement>(null)
  const id = useId()
  const [pose, setPose] = useState<MascotPose>(() => (isStill() ? 'match' : 'wait'))

  useEffect(() => {
    const box = boom.current!
    if (!dialog.current!.open) dialog.current!.showModal()
    // Som e vibração não são movimento: valem também com a animação reduzida.
    cue('match')
    if (isStill()) return
    box.animate([{ clipPath: 'circle(0% at 50% 46%)' }, { clipPath: 'circle(120% at 50% 46%)' }], {
      duration: 520,
      easing: 'cubic-bezier(.3,0,.2,1)',
    })
    box
      .querySelectorAll('.glyph')
      .forEach((glyph, i) =>
        glyph.animate(FALL, { duration: 640, delay: 220 + i * 55, fill: 'backwards' }),
      )
    box
      .querySelector('.won')!
      .animate([{ transform: 'scale(0) rotate(-40deg)' }, { transform: 'none' }], {
        duration: 520,
        delay: 720,
        easing: 'cubic-bezier(.3,1.6,.5,1)',
        fill: 'backwards',
      })
    const timers = POSES.map(([at, next]) => setTimeout(() => setPose(next), at))
    timers.push(setTimeout(() => sparks(box), 900))
    return () => timers.forEach(clearTimeout)
  }, [])

  return (
    <dialog ref={dialog} className="celebration" aria-labelledby={id} onClose={props.onClose}>
      <div className="boom" ref={boom}>
        <div className="boom-in">
          <h2 id={id}>
            <MatchLettering label={t('match')} />
          </h2>
          <div className={cx('pair', props.wide && 'pair-wide')}>
            <Mascot kind="planet" pose={pose} />
            <div className="won">
              {props.tag}
              <div className="won-art">{props.art}</div>
              <h3>{props.title}</h3>
            </div>
            <Mascot kind="star" pose={pose} />
          </div>
          {props.children}
          <Button onClick={() => dialog.current!.close()}>{props.action}</Button>
          {props.after}
        </div>
      </div>
    </dialog>
  )
}
