import type { Prisma } from '@/generated/prisma/client'
import { addMatchCard } from '@/modules/chat/cards'
import { changeOrbit, type OrbitAccess, type Tx } from '@/modules/orbits/access'
import { exportCutoff } from '@/modules/orbits/departure'
import { notifyOther } from '@/modules/notifications/notify'
import { announce } from '@/modules/orbits/events'
import { grant } from '@/modules/planet/achievements'
import type { AchievementKey } from '@/modules/planet/rules'
import { dropPlan } from '@/modules/planning/plans'
import { getDb } from '@/platform/db'
import { HttpError } from '@/platform/http'
import type { VoteInput, VotesChoice } from './rules'

/** Com menos itens, a Volta completa sairia em poucos votos, como numa coleção de 3 filmes. */
export const FULL_ROUND_MIN = 20

/**
 * Votou em toda a temporada do item, ou em todo o universo dele? Olha só os votos da própria
 * pessoa, e qualquer voto conta: nenhuma conquista premia curtir.
 */
async function finishedBy(tx: Tx, { orbitId, slot }: OrbitAccess, itemId: string) {
  const [done] = await tx.$queryRaw<{ season: boolean | null; universe: boolean }[]>`
    SELECT count(v.item_id) = count(*) AND count(*) >= ${FULL_ROUND_MIN} AS universe,
      bool_and(v.item_id IS NOT NULL) FILTER (WHERE i.season = this.season) AS season
    FROM item this JOIN item i ON i.universe_id = this.universe_id
    LEFT JOIN vote v
      ON v.orbit_id = ${orbitId}::uuid AND v.slot = ${slot}::slot AND v.item_id = i.id
    WHERE this.id = ${itemId}::uuid`
  const keys: AchievementKey[] = []
  // Sem temporada, como em um filme, não há temporada para completar.
  if (done?.season) keys.push('season')
  if (done?.universe) keys.push('universe')
  return keys
}

/**
 * Grava o voto e acerta o match na mesma transação, com a órbita travada (ADR 0003).
 * A resposta só fala do match, que os dois podem ver. Sem match, ela é sempre igual: não distingue
 * se a outra pessoa não votou, não curtiu, marcou Talvez ou nem entrou na órbita.
 * `earned` são as conquistas novas de quem votou, que dependem só dos votos dela e de matches.
 */
export const castVote = (access: OrbitAccess, { itemId, value, endMatch, endPlan }: VoteInput) =>
  changeOrbit(access, async (tx) => {
    const { orbitId, slot } = access
    const key = { orbitId, itemId }
    // Item de universo de outra órbita, ou apagado, é como um que não existe (ADR 0039).
    const item = await tx.item.findFirst({
      where: { id: itemId, removedAt: null, universe: { OR: [{ orbitId: null }, { orbitId }] } },
      select: { universe: { select: { source: true } } },
    })
    if (!item) throw new HttpError(404, 'ITEM_NOT_FOUND')
    const match = await tx.match.findUnique({ where: { orbitId_itemId: key } })
    const active = match?.status === 'ACTIVE'
    // Cobre também o match que nasceu enquanto a tela mostrava dados antigos.
    if (active && value !== 'LIKE' && !endMatch) throw new HttpError(409, 'MATCH_WOULD_END')
    const planned = active && match.experience === 'PLANNED'
    if (planned && value !== 'LIKE' && !endPlan) throw new HttpError(409, 'PLAN_WOULD_END')

    await tx.vote.upsert({
      where: { orbitId_itemId_slot: { ...key, slot } },
      create: { ...key, slot, value },
      update: { value },
    })
    // Universo da órbita não conta: com 3 itens, a conquista sairia de graça.
    const own = item.universe.source !== 'ORBIT' ? await finishedBy(tx, access, itemId) : []
    const mutual = (await tx.vote.count({ where: { ...key, value: 'LIKE' } })) === 2

    if (mutual && !active) {
      const { id } = await tx.match.upsert({
        where: { orbitId_itemId: key },
        create: key,
        update: { status: 'ACTIVE', activatedAt: new Date() },
      })
      await addMatchCard(tx, orbitId, id)
      await announce(tx, orbitId, id)
      // Refeito não avisa no aparelho: contaria que alguém mudou de ideia.
      if (!match) notifyOther(tx, slot, 'matches')
      const earned = await grant(tx, access, { together: true, own })
      return { match: { id, isNew: true }, earned }
    }
    if (!mutual && active) {
      await tx.match.update({ where: { id: match.id }, data: { status: 'INACTIVE' } })
      // O que já foi realizado continua registrado.
      if (planned) await dropPlan(tx, match.id)
      // Sem aviso: ao vivo, ele mostraria o instante em que alguém mudou de ideia.
    }
    // Repetir um like já combinado, como em uma nova tentativa de rede, devolve o mesmo match.
    return {
      match: mutual ? { id: match!.id, isNew: false } : null,
      earned: await grant(tx, access, { own }),
    }
  })

/**
 * Antes de convidar outra pessoa, quem já votou escolhe o destino dos votos. Só vale na órbita em
 * espera, em que todos os votos são de quem convida e ainda não existe match.
 */
export async function settleVotes(tx: Tx, orbitId: string, choice: VotesChoice) {
  if (choice === 'keep') return
  if (choice === 'delete') return void (await tx.vote.deleteMany({ where: { orbitId } }))
  if (await tx.vote.count({ where: { orbitId } })) throw new HttpError(409, 'VOTES_CHOICE_NEEDED')
}

const itemNames = {
  select: { title: true, originalTitle: true, season: true, episode: true },
} as const

/** Ordem fixa: a do banco sugeriria quando cada voto foi dado. */
const byEpisode: Prisma.VoteOrderByWithRelationInput[] & Prisma.MatchOrderByWithRelationInput[] = [
  { orbitId: 'asc' },
  { item: { season: 'asc' } },
  { item: { episode: 'asc' } },
  { itemId: 'asc' },
]

/** Para o arquivo da pessoa: os próprios votos e os matches, que são dos dois. */
export async function exportVotes(userId: string) {
  const db = getDb()
  const visible = { OR: [{ endedAt: null }, { endedAt: { gte: exportCutoff() } }] }
  const [votes, matches] = await Promise.all([
    db.vote.findMany({
      where: { member: { userId, orbit: visible } },
      select: { orbitId: true, value: true, item: itemNames },
      orderBy: byEpisode,
    }),
    db.match.findMany({
      where: { orbit: { members: { some: { userId } }, ...visible } },
      select: {
        orbitId: true,
        status: true,
        experience: true,
        item: itemNames,
        plan: { select: { startsAt: true } },
        // Só os de quem pediu o arquivo.
        favorites: { where: { member: { userId } }, select: { slot: true } },
      },
      orderBy: byEpisode,
    }),
  ])
  return {
    votes,
    matches: matches.map(({ plan, favorites, ...match }) => ({
      ...match,
      plannedFor: plan?.startsAt ?? null,
      myFavorite: favorites.length > 0,
    })),
  }
}
