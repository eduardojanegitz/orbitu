import type { OrbitAccess } from './access'
import { getDb } from '@/platform/db'

/**
 * O universo que a própria pessoa escolheu por último nesta órbita. É dela só: se fosse da dupla,
 * a tela de uma mudaria quando a outra trocasse, contando o que a outra explora (ADR 0038).
 */
export const chosenUniverseOf = async ({ orbitId, slot }: OrbitAccess) =>
  (
    await getDb().orbitMember.findUnique({
      where: { orbitId_slot: { orbitId, slot } },
      select: { universeId: true },
    })
  )?.universeId ?? null

export const rememberUniverse = ({ orbitId, slot }: OrbitAccess, universeId: string) =>
  getDb().orbitMember.update({ where: { orbitId_slot: { orbitId, slot } }, data: { universeId } })
