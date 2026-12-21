'use client'

import { useLinkStatus } from 'next/link'

/**
 * Dentro de um `Link`: a órbita gira enquanto a tela não chega. O esqueleto só aparece depois que o
 * código da página chega, e num celular lento isso passa dos 200 ms (ADR 0035). Com `corner`, fica no
 * canto do link, sem mudar o desenho dele.
 */
export function LinkPending({ corner = false }: { corner?: boolean }) {
  const { pending } = useLinkStatus()
  return (
    <span
      className={corner ? 'link-pending link-pending-corner' : 'link-pending'}
      data-pending={pending || undefined}
      aria-hidden="true"
    />
  )
}
