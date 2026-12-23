import type { ExperienceStatus, MatchStatus } from '@/generated/prisma/enums'
import { formOf, imageUrl, presentTexts, withKind } from '@/modules/catalog/present'
import type { OrbitAccess, Tx } from '@/modules/orbits/access'
import { getDb } from '@/platform/db'

type Shared = {
  status: MatchStatus
  experience: ExperienceStatus
  plan: { startsAt: Date; revision: string; remind: boolean } | null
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
  item: withKind,
  plan: { select: { startsAt: true, revision: true, remind: true } },
} as const

/**
 * Os matches da órbita, iguais para as duas pessoas. Os mais novos vêm primeiro, mas a hora não
 * sai daqui: ela diria quando alguém votou. Um match desfeito não diz quem o desfez.
 */
export async function getMatches({ orbitId }: OrbitAccess, universeId?: string) {
  const rows = await getDb().match.findMany({
    // O universo é escolha de quem olha; a lista de cada universo é igual para os dois. Item
    // apagado de um universo da órbita sai daqui; o card da conversa continua.
    where: { orbitId, item: { removedAt: null, ...(universeId && { universeId }) } },
    select: shared,
    orderBy: [{ activatedAt: 'desc' }, { id: 'asc' }],
  })
  return rows.map(({ item, ...match }) => {
    const { title, titleLanguage } = presentTexts(item)
    return {
      id: item.id,
      title,
      titleLanguage,
      form: formOf(item.universe.kind),
      season: item.season,
      episode: item.episode,
      image: imageUrl(item.imagePath, 300),
      ...presentShared(match),
    }
  })
}

/** Sem match, a resposta é a mesma de um item que não existe: não diz se alguém já votou. */
export async function getMatch({ orbitId, slot }: OrbitAccess, itemId: string) {
  const row = await getDb().match.findUnique({
    where: { orbitId_itemId: { orbitId, itemId }, item: { removedAt: null } },
    select: { ...shared, unseen: true },
  })
  if (!row) return null
  const { item, unseen, ...match } = row
  return {
    id: item.id,
    ...presentTexts(item),
    form: formOf(item.universe.kind),
    season: item.season,
    episode: item.episode,
    minutes: item.runtimeMinutes,
    image: imageUrl(item.imagePath),
    /** Só o de quem pergunta. */
    isNew: unseen.includes(slot),
    ...presentShared(match),
  }
}

export type MatchDetail = NonNullable<Awaited<ReturnType<typeof getMatch>>>

/** Só o módulo `planning` muda a experiência, e sempre com a órbita travada. */
export const setExperience = (tx: Tx, id: string, experience: ExperienceStatus) =>
  tx.match.update({ where: { id }, data: { experience } })

/** Matches ainda válidos que a pessoa não encontrou em Nossos, por órbita. Só ela recebe isto. */
export async function countNewMatches(userId: string, orbitId?: string) {
  const rows = await getDb().$queryRaw<{ orbit_id: string; count: number }[]>`
    SELECT m.orbit_id, count(*)::int AS count
    FROM orbit_member me
    JOIN match m ON m.orbit_id = me.orbit_id AND m.status = 'ACTIVE' AND me.slot = ANY(m.unseen)
    WHERE me.user_id = ${userId}
      AND (${orbitId ?? null}::uuid IS NULL OR me.orbit_id = ${orbitId ?? null}::uuid)
    GROUP BY m.orbit_id`
  return new Map(rows.map(({ orbit_id, count }) => [orbit_id, count]))
}

export const getNewMatches = async ({ userId, orbitId }: OrbitAccess) =>
  (await countNewMatches(userId, orbitId)).get(orbitId) ?? 0

/** Fica com quem abriu a lista ou o match: a outra pessoa não sabe. */
export const markMatchesSeen = ({ orbitId, slot }: OrbitAccess, itemId?: string) =>
  getDb().$executeRaw`
    UPDATE match SET unseen = array_remove(unseen, ${slot}::slot)
    WHERE orbit_id = ${orbitId}::uuid AND ${slot}::slot = ANY(unseen)
      AND (${itemId ?? null}::uuid IS NULL OR item_id = ${itemId ?? null}::uuid)`
