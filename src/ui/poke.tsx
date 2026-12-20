'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cx } from './cx'
import { Mascot } from './mascots/mascot'
import type { MascotKind, MascotPose } from './mascots/rig'
import { cue } from './sound'

const REACTIONS: MascotPose[] = ['oops', 'like', 'five']
/** Cutucadas seguidas, sem parar mais que isto entre uma e outra. */
const STREAK_MS = 1500
const DIZZY_AT = 5
const DIZZY_MS = 2600

type PokeProps = {
  kind: MascotKind
  pose: MascotPose
  label: string
  className?: string
  onPoke: () => void
  children?: ReactNode
}

function Poke({ kind, pose, label, className, onPoke, children }: PokeProps) {
  return (
    <button type="button" className={cx('poke', className)} aria-label={label} onClick={onPoke}>
      <Mascot kind={kind} pose={pose} />
      {children}
    </button>
  )
}

type DuoProps = {
  pose?: MascotPose
  /** Sem `className`, os dois entram soltos no lugar de quem chama, como no início da landing. */
  className?: string
  planetClassName?: string
  starClassName?: string
}

/**
 * Surpresa escondida: cada mascote reage a um toque. Cinco toques seguidos no Planeta disparam o
 * anel, e a Estrela comenta. Não muda nada no app e não dá prêmio (ADR 0034).
 */
export function Duo({ pose = 'idle', className, planetClassName, starClassName }: DuoProps) {
  const t = useTranslations('mascots')
  const [planet, setPlanet] = useState<MascotPose | null>(null)
  const [star, setStar] = useState<MascotPose | null>(null)
  const [dizzy, setDizzy] = useState(false)
  const streak = useRef({ count: 0, last: 0 })
  const turn = useRef(0)

  useEffect(() => {
    if (!planet && !star) return
    const timer = setTimeout(
      () => {
        setPlanet(null)
        setStar(null)
        setDizzy(false)
      },
      dizzy ? DIZZY_MS : 1400,
    )
    return () => clearTimeout(timer)
  }, [planet, star, dizzy])

  const react = () => REACTIONS[turn.current++ % REACTIONS.length]!
  const pokePlanet = () => {
    const now = Date.now()
    const { count, last } = streak.current
    const next = now - last < STREAK_MS ? count + 1 : 1
    streak.current = { count: next === DIZZY_AT ? 0 : next, last: now }
    if (next < DIZZY_AT) return setPlanet(react())
    cue('dizzy')
    setDizzy(true)
    setPlanet('oops')
    setStar('maybe')
  }
  const pair = (
    <>
      <Poke
        kind="planet"
        pose={planet ?? pose}
        label={t('pokePlanet')}
        className={cx(planetClassName, dizzy && 'dizzy')}
        onPoke={pokePlanet}
      />
      <Poke
        kind="star"
        pose={star ?? pose}
        label={t('pokeStar')}
        className={starClassName}
        onPoke={() => setStar(react())}
      >
        <span className="poke-say" role="status">
          {dizzy && t('dizzy')}
        </span>
      </Poke>
    </>
  )
  return className ? <div className={className}>{pair}</div> : pair
}
