'use client'

import { useEffect, useState } from 'react'
import { cx } from '@/ui/cx'
import { Mascot } from '@/ui/mascots/mascot'
import type { MascotKind, MascotPose } from '@/ui/mascots/rig'

const REACTIONS: MascotPose[] = ['oops', 'like', 'five']

/** Surpresa escondida: o mascote reage a cada toque. */
export function Poke(props: { kind: MascotKind; label: string; className?: string }) {
  const [count, setCount] = useState(0)
  const [reacting, setReacting] = useState(false)
  useEffect(() => {
    if (!count) return
    const timer = setTimeout(() => setReacting(false), 1400)
    return () => clearTimeout(timer)
  }, [count])
  return (
    <button
      type="button"
      className={cx('cursor-pointer', props.className)}
      aria-label={props.label}
      onClick={() => {
        setCount(count + 1)
        setReacting(true)
      }}
    >
      <Mascot
        kind={props.kind}
        pose={reacting ? REACTIONS[(count - 1) % REACTIONS.length] : 'idle'}
      />
    </button>
  )
}
