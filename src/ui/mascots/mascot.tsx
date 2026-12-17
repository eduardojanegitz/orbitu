'use client'

import { useEffect, useRef } from 'react'
import { useTranslations } from 'next-intl'
import { MascotRig, type MascotKind, type MascotPose } from './rig'

type MascotProps = { kind: MascotKind; pose?: MascotPose; className?: string }

export function Mascot({ kind, pose = 'idle', className }: MascotProps) {
  const t = useTranslations('mascots')
  const host = useRef<HTMLDivElement>(null)
  const rig = useRef<MascotRig | null>(null)

  useEffect(() => {
    // Nasce parado; o efeito seguinte aplica a pose pedida.
    rig.current = new MascotRig(host.current!, kind, 'idle')
    return () => rig.current?.destroy()
  }, [kind])

  useEffect(() => rig.current?.pose(pose), [kind, pose])

  return (
    <div
      ref={host}
      className={className}
      style={{ aspectRatio: '328 / 350' }}
      role="img"
      aria-label={t('label', { name: t(`names.${kind}`), mood: t(`moods.${pose}`) })}
    />
  )
}
