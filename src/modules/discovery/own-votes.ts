import { imageUrl, presentTexts } from '@/modules/catalog/present'
import type { OrbitAccess } from '@/modules/orbits/access'
import { getDb } from '@/platform/db'
import type { VoteInput } from './rules'

type Filter = { season?: number; value?: VoteInput['value'] }

/**
 * Os votos da própria pessoa, na ordem do catálogo: a hora do voto não existe (ADR 0019).
 * Da outra pessoa, só o que as duas já veem: se o item é um match ativo.
 */
export async function getOwnVotes(
  { orbitId, slot }: OrbitAccess,
  slug: string,
  { season, value }: Filter = {},
) {
  const db = getDb()
  const [votes, matches] = await Promise.all([
    db.vote.findMany({
      where: { orbitId, slot, value, item: { universe: { slug }, season } },
      select: { value: true, item: true },
      orderBy: [{ item: { season: 'asc' } }, { item: { episode: 'asc' } }],
    }),
    db.match.findMany({ where: { orbitId, status: 'ACTIVE' }, select: { itemId: true } }),
  ])
  const matched = new Set(matches.map(({ itemId }) => itemId))
  return votes.map((vote) => {
    const { title, titleLanguage } = presentTexts(vote.item)
    return {
      id: vote.item.id,
      title,
      titleLanguage,
      season: vote.item.season,
      episode: vote.item.episode,
      image: imageUrl(vote.item.imagePath, 300),
      value: vote.value,
      matched: matched.has(vote.item.id),
    }
  })
}

export type OwnVote = Awaited<ReturnType<typeof getOwnVotes>>[number]
