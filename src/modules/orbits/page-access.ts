import { notFound } from 'next/navigation'
import { cache } from 'react'
import { requirePageUser } from '@/modules/identity/current-user'
import { HttpError } from '@/platform/http'
import { requireOrbitAccess } from './access'

/**
 * Para páginas: quem não participa vê a mesma tela de endereço inexistente. A resposta vale só
 * para o pedido em andamento, em que layout e página perguntam a mesma coisa.
 */
export const requirePageOrbit = cache(async (orbitId: string) => {
  const user = await requirePageUser()
  try {
    return { user, access: await requireOrbitAccess(user.id, orbitId) }
  } catch (error) {
    if (error instanceof HttpError) notFound()
    throw error
  }
})
