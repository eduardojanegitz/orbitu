import type { OrbitAccess } from '@/modules/orbits/access'
import { getDb } from '@/platform/db'
import { HttpError } from '@/platform/http'
import { ACHIEVEMENTS, lookOf, rivals, type PlanetChange } from './rules'

const look = { id: true, planetSurface: true, planetColor: true } as const

/** O álbum da própria pessoa. `userId` vem da sessão. */
export async function getAlbum(userId: string) {
  const { achievements, ...user } = await getDb().user.findUniqueOrThrow({
    where: { id: userId },
    select: { ...look, achievements: { select: { key: true, worn: true, seen: true } } },
  })
  return {
    look: lookOf(user.id, user.planetSurface, user.planetColor),
    earned: ACHIEVEMENTS.flatMap((key) => {
      const row = achievements.find((achievement) => achievement.key === key)
      return row ? [{ key, worn: row.worn, isNew: !row.seen }] : []
    }),
  }
}
export type Album = Awaited<ReturnType<typeof getAlbum>>

export const countNewPieces = (userId: string) =>
  getDb().achievement.count({ where: { userId, seen: false } })

/** Os planetas da dupla, sempre na mesma ordem. Só superfície e cor: as peças são de cada um. */
export async function getPlanets({ orbitId }: Pick<OrbitAccess, 'orbitId'>) {
  const members = await getDb().orbitMember.findMany({
    where: { orbitId },
    select: { user: { select: look } },
    orderBy: { slot: 'asc' },
  })
  return members.map(({ user }) => lookOf(user.id, user.planetSurface, user.planetColor))
}

export async function changePlanet(userId: string, change: PlanetChange) {
  const db = getDb()
  if ('surface' in change)
    return void (await db.user.update({
      where: { id: userId },
      data: { planetSurface: change.surface, planetColor: change.color },
      select: { id: true },
    }))
  if ('seen' in change)
    return void (await db.achievement.updateMany({
      where: { userId, key: { in: change.seen } },
      data: { seen: true },
    }))
  const { key, worn } = change
  await db.$transaction(async (tx) => {
    // Dois aparelhos ao mesmo tempo não deixam duas peças na cintura.
    await tx.$executeRaw`SELECT 1 FROM "user" WHERE id = ${userId} FOR NO KEY UPDATE`
    const { count } = await tx.achievement.updateMany({
      where: { userId, key },
      data: { worn, seen: true },
    })
    if (!count) throw new HttpError(404, 'NOT_FOUND')
    if (worn)
      await tx.achievement.updateMany({
        where: { userId, key: { in: rivals(key) } },
        data: { worn: false },
      })
  })
}

/** Para o arquivo da pessoa. */
export async function exportPlanet(userId: string) {
  const { look: planet, earned } = await getAlbum(userId)
  return {
    planet,
    achievements: earned.map(({ key, worn }) => ({ achievement: key, onPlanet: worn })),
  }
}
