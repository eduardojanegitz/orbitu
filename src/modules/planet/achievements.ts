import type { Tx } from '@/modules/orbits/access'
import { metTogether, type AchievementKey } from './rules'

type Reached = {
  /** Algo dos dois mudou: um aceite, um match ou um realizado. */
  together?: boolean
  /** O que a própria pessoa cumpriu sozinha. */
  own?: AchievementKey[]
}

/**
 * Concede na mesma transação do que foi cumprido, e por isso nada se perde se aquilo for desfeito
 * depois. A chave do banco impede a repetição. Devolve só as novas de quem agiu: as da outra
 * pessoa nunca saem daqui.
 */
export async function grant(
  tx: Tx,
  { orbitId, userId }: { orbitId: string; userId: string },
  { together, own = [] }: Reached,
): Promise<AchievementKey[]> {
  const data = own.map((key) => ({ userId, key }))
  if (together) {
    const members = await tx.orbitMember.findMany({ where: { orbitId }, select: { userId: true } })
    const count = (where: object) => tx.match.count({ where: { orbitId, ...where } })
    const keys = metTogether({
      matches: await count({}),
      active: await count({ status: 'ACTIVE' }),
      completed: await count({ experience: 'COMPLETED' }),
    })
    data.push(...members.flatMap((member) => keys.map((key) => ({ userId: member.userId, key }))))
  }
  if (!data.length) return []
  // Sempre na mesma ordem: a mesma pessoa pode conquistar em duas órbitas ao mesmo tempo, e assim
  // uma transação espera a outra em vez de as duas se travarem.
  data.sort((a, b) => (a.userId + a.key < b.userId + b.key ? -1 : 1))
  const created = await tx.achievement.createManyAndReturn({
    data,
    skipDuplicates: true,
    select: { userId: true, key: true },
  })
  return created.filter((row) => row.userId === userId).map(({ key }) => key as AchievementKey)
}
