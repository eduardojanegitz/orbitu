import { MascotRig, type MascotKind, type MascotPose } from '@app/ui/mascots/rig'
import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import { useCurrentFrame } from 'remotion'
import { COR } from './tema'

export type Pose = [em: number, pose: MascotPose]
type Relogio = { t: number; blink: number }

/**
 * O mascote do próprio app. Lá ele corre num laço do navegador; aqui cada quadro avança as mesmas
 * molas em 1/60 s, para o vídeo sair sempre igual.
 */
export function Mascote({
  tipo,
  poses,
  tamanho,
  linha = COR.tinta,
  fase = 1,
  style,
}: {
  tipo: MascotKind
  poses: Pose[]
  tamanho: number
  linha?: string
  fase?: number
  style?: CSSProperties
}) {
  const f = Math.max(0, useCurrentFrame())
  const host = useRef<HTMLDivElement>(null)
  const estado = useRef<{ rig: MascotRig; f: number } | null>(null)
  useLayoutEffect(() => {
    let e = estado.current
    if (!e || f < e.f) {
      const rig = new MascotRig(host.current!, tipo, poses[0]?.[1] ?? 'idle')
      rig.destroy() // Sai do laço do navegador; quem anda com ele é o quadro.
      Object.assign(rig as unknown as Relogio, { t: fase, blink: 2.4 + (fase % 2) })
      e = estado.current = { rig, f: 0 }
      rig.step(1 / 120)
    }
    while (e.f < f) {
      e.f++
      const nova = poses.find(([em], i) => i > 0 && em === e.f)
      if (nova) e.rig.pose(nova[1])
      e.rig.step(1 / 120)
      e.rig.step(1 / 120)
    }
    const svg = host.current!.firstElementChild as SVGSVGElement
    svg.style.cssText = 'display:block;width:100%;height:100%;overflow:visible'
  })
  return (
    <div
      ref={host}
      style={{
        width: tamanho,
        height: (tamanho * 350) / 328,
        ['--line' as string]: linha,
        ...style,
      }}
    />
  )
}
