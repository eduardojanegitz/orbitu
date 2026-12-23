import { cache } from 'react'
import type { OrbitAccess } from '@/modules/orbits/access'
import { chosenUniverseOf, rememberUniverse } from '@/modules/orbits/universe-choice'
import { HttpError } from '@/platform/http'
import { isPicks } from './picks'
import { isReady } from './ready'
import { listChoices, seasonsOf, tagsOf } from './universes'

/**
 * O universo em que a pessoa está nesta órbita: o último que ela escolheu, se continua publicado
 * ou ainda existe na órbita, ou o primeiro da lista. Baralho, votos, Nossos, céu e roleta leem daqui.
 */
export const currentUniverse = cache(async (access: OrbitAccess) => {
  const [choices, chosen] = await Promise.all([
    listChoices(access.orbitId),
    chosenUniverseOf(access),
  ])
  const remembered = choices.find(({ id }) => id === chosen)
  const picked = remembered ?? choices[0]
  if (!picked) return null
  const [seasons, tags] = await Promise.all([
    picked.kind === 'TV_SERIES' ? seasonsOf(picked.id) : [],
    isPicks(picked.kind) || isReady(picked.kind) ? tagsOf(picked.id) : [],
  ])
  /** Sem escolha, Descobrir mostra todos os universos em vez de abrir o primeiro (ADR 0049). */
  const undecided = !remembered && choices.length > 1
  return { ...picked, seasons, tags, choices, undecided }
})

export type CurrentUniverse = NonNullable<Awaited<ReturnType<typeof currentUniverse>>>

/** Só os publicados e os desta órbita: um id qualquer enviado pela tela não muda nada. */
export async function chooseUniverse(access: OrbitAccess, universeId: string) {
  const choices = await listChoices(access.orbitId)
  if (!choices.some(({ id }) => id === universeId)) throw new HttpError(404, 'NOT_FOUND')
  await rememberUniverse(access, universeId)
}
