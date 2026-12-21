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
  universeId: string,
  { season, value }: Filter = {},
) {
  const db = getDb()
  const [votes, matches] = await Promise.all([
    db.vote.findMany({
      where: { orbitId, slot, value, item: { universeId, season } },
      select: { value: true, item: true },
      // Filmes não têm temporada: ficam na ordem de lançamento. Os da órbita, na da dupla.
      orderBy: [
        { item: { position: 'asc' } },
        { item: { season: 'asc' } },
        { item: { episode: 'asc' } },
        { item: { airDate: 'asc' } },
      ],
    }),
    db.match.findMany({
      where: { orbitId, status: 'ACTIVE' },
      select: { itemId: true, experience: true },
    }),
  ])
  const matched = new Map(matches.map(({ itemId, experience }) => [itemId, experience]))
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
      planned: matched.get(vote.item.id) === 'PLANNED',
    }
  })
}

export type OwnVote = Awaited<ReturnType<typeof getOwnVotes>>[number]
