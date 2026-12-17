'use client'

import { useEffect, useRef, type ReactNode } from 'react'

type StepProps = { title: string; focus?: boolean; children: ReactNode }

/** Uma etapa da tela. Ao trocar de etapa, o foco vai para o título novo. */
export function Step({ title, focus = false, children }: StepProps) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (focus) ref.current?.focus()
  }, [focus])
  return (
    <div className="grid gap-5">
      <h1 ref={ref} tabIndex={-1} className="text-(length:--text-heading) outline-none">
        {title}
      </h1>
      {children}
    </div>
  )
}
