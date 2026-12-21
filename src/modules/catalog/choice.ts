import { cache } from 'react'
import type { OrbitAccess } from '@/modules/orbits/access'
import { chosenUniverseOf, rememberUniverse } from '@/modules/orbits/universe-choice'
import { HttpError } from '@/platform/http'
import { listChoices, seasonsOf } from './universes'

/**
 * O universo em que a pessoa está nesta órbita: o último que ela escolheu, se continua publicado
 * ou ainda existe na órbita, ou o primeiro da lista. Baralho, votos, Nossos, céu e roleta leem daqui.
 */
export const currentUniverse = cache(async (access: OrbitAccess) => {
  const [choices, chosen] = await Promise.all([
    listChoices(access.orbitId),
    chosenUniverseOf(access),
  ])
  const picked = choices.find(({ id }) => id === chosen) ?? choices[0]
  if (!picked) return null
  const seasons = picked.kind === 'TV_SERIES' ? await seasonsOf(picked.id) : []
  return { ...picked, seasons, choices }
})

export type CurrentUniverse = NonNullable<Awaited<ReturnType<typeof currentUniverse>>>

/** Só os publicados e os desta órbita: um id qualquer enviado pela tela não muda nada. */
export async function chooseUniverse(access: OrbitAccess, universeId: string) {
  const choices = await listChoices(access.orbitId)
  if (!choices.some(({ id }) => id === universeId)) throw new HttpError(404, 'NOT_FOUND')
  await rememberUniverse(access, universeId)
}
