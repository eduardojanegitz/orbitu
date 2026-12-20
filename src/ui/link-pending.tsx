'use client'

import { useLinkStatus } from 'next/link'

/** Dentro de um `Link` que não tem esqueleto a mostrar: a órbita gira enquanto a tela não chega. */
export function LinkPending() {
  const { pending } = useLinkStatus()
  return <span className="link-pending" data-pending={pending || undefined} aria-hidden="true" />
}
