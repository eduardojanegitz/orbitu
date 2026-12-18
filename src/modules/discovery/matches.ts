import type { ExperienceStatus, MatchStatus } from '@/generated/prisma/enums'
import { imageUrl, presentTexts } from '@/modules/catalog/present'
import type { OrbitAccess, Tx } from '@/modules/orbits/access'
import { getDb } from '@/platform/db'

type Shared = {
  status: MatchStatus
  experience: ExperienceStatus
  plan: { startsAt: Date; revision: string } | null
}

/** O plano só conta em match ativo; o realizado continua registrado mesmo depois de desfeito. */
export const presentShared = ({ status, experience, plan }: Shared) => ({
  active: status === 'ACTIVE',
  experience,
  plan: experience === 'PLANNED' ? plan : null,
})

const shared = {
  status: true,
  experience: true,
  item: true,
  plan: { select: { startsAt: true, revision: true } },
} as const

/**
 * Os matches da órbita, iguais para as duas pessoas. Os mais novos vêm primeiro, mas a hora não
 * sai daqui: ela diria quando alguém votou. Um match desfeito não diz quem o desfez.
 */
export async function getMatches({ orbitId }: OrbitAccess) {
  const rows = await getDb().match.findMany({
    where: { orbitId },
    select: shared,
    orderBy: [{ activatedAt: 'desc' }, { id: 'asc' }],
  })
  return rows.map(({ item, ...match }) => {
    const { title, titleLanguage } = presentTexts(item)
    return {
      id: item.id,
      title,
      titleLanguage,
      season: item.season,
      episode: item.episode,
      image: imageUrl(item.imagePath, 300),
      ...presentShared(match),
    }
  })
}

/** Sem match, a resposta é a mesma de um item que não existe: não diz se alguém já votou. */
export async function getMatch({ orbitId }: OrbitAccess, itemId: string) {
  const row = await getDb().match.findUnique({
    where: { orbitId_itemId: { orbitId, itemId } },
    select: shared,
  })
  if (!row) return null
  const { item, ...match } = row
  return {
    id: item.id,
    ...presentTexts(item),
    season: item.season,
    episode: item.episode,
    minutes: item.runtimeMinutes,
    image: imageUrl(item.imagePath),
    ...presentShared(match),
  }
}

export type MatchDetail = NonNullable<Awaited<ReturnType<typeof getMatch>>>

/** Só o módulo `planning` muda a experiência, e sempre com a órbita travada. */
export const setExperience = (tx: Tx, id: string, experience: ExperienceStatus) =>
  tx.match.update({ where: { id }, data: { experience } })
