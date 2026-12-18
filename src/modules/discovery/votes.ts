import type { Prisma } from '@/generated/prisma/client'
import { addMatchCard } from '@/modules/chat/cards'
import { changeOrbit, type OrbitAccess, type Tx } from '@/modules/orbits/access'
import { exportCutoff } from '@/modules/orbits/departure'
import { dropPlan } from '@/modules/planning/plans'
import { getDb } from '@/platform/db'
import { HttpError } from '@/platform/http'
import type { VoteInput, VotesChoice } from './rules'

/** Aviso só com o id do match. Nunca diz quem agiu, e voto sem match não passa por aqui. */
const announce = (tx: Tx, orbitId: string, matchId: string) =>
  tx.outboxEvent.create({ data: { orbitId, matchId, kind: 'MATCH_CHANGED' } })

/**
 * Grava o voto e acerta o match na mesma transação, com a órbita travada (ADR 0003).
 * A resposta só fala do match, que os dois podem ver. Sem match, ela é sempre igual: não distingue
 * se a outra pessoa não votou, não curtiu, marcou Talvez ou nem entrou na órbita.
 */
export const castVote = (access: OrbitAccess, { itemId, value, endMatch, endPlan }: VoteInput) =>
  changeOrbit(access, async (tx) => {
    const { orbitId, slot } = access
    const key = { orbitId, itemId }
    if (!(await tx.item.count({ where: { id: itemId } })))
      throw new HttpError(404, 'ITEM_NOT_FOUND')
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
    const mutual = (await tx.vote.count({ where: { ...key, value: 'LIKE' } })) === 2

    if (mutual && !active) {
      const { id } = await tx.match.upsert({
        where: { orbitId_itemId: key },
        create: key,
        update: { status: 'ACTIVE', activatedAt: new Date() },
      })
      await addMatchCard(tx, orbitId, id)
      await announce(tx, orbitId, id)
      return { match: { id, isNew: true } }
    }
    if (!mutual && active) {
      await tx.match.update({ where: { id: match.id }, data: { status: 'INACTIVE' } })
      // O que já foi realizado continua registrado.
      if (planned) await dropPlan(tx, match.id)
      await announce(tx, orbitId, match.id)
    }
    // Repetir um like já combinado, como em uma nova tentativa de rede, devolve o mesmo match.
    return { match: mutual ? { id: match!.id, isNew: false } : null }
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

const EVENT_DAYS = 7

/** Aviso antigo não serve a ninguém: quem reconecta busca o estado atual. */
export const purgeOldEvents = async (now = Date.now()) =>
  (
    await getDb().outboxEvent.deleteMany({
      where: { createdAt: { lt: new Date(now - EVENT_DAYS * 24 * 60 * 60 * 1000) } },
    })
  ).count
