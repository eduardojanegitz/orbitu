import { Prisma } from '@/generated/prisma/client'
import { imageUrl, presentTexts } from '@/modules/catalog/present'
import type { OrbitAccess } from '@/modules/orbits/access'
import { getDb } from '@/platform/db'

const BATCH = 12

type Row = {
  id: string
  title: string | null
  originalTitle: string
  overview: string | null
  originalOverview: string | null
  originalLanguage: string
  season: number | null
  episode: number | null
  year: number | null
  minutes: number | null
  imagePath: string | null
}

/**
 * Os próximos cards da pessoa. A ordem vem de um hash da pessoa, da órbita e do item: parece
 * aleatória, é igual em qualquer aparelho e não precisa ser guardada. Como só entram itens sem
 * voto, não há página para errar: votar em um card é o que faz o próximo aparecer.
 * A contagem é só da própria pessoa.
 */
export async function getDeck(
  { orbitId, userId, slot }: OrbitAccess,
  slug: string,
  season?: number,
) {
  const db = getDb()
  const scope = Prisma.sql`u.slug = ${slug} ${
    season === undefined ? Prisma.empty : Prisma.sql`AND i.season = ${season}`
  }`
  const mine = Prisma.sql`v.orbit_id = ${orbitId}::uuid AND v.slot = ${slot}::slot AND v.item_id = i.id`
  const [rows, counts] = await Promise.all([
    db.$queryRaw<Row[]>`
      SELECT i.id, i.title, i.original_title AS "originalTitle", i.overview,
        i.original_overview AS "originalOverview", i.original_language AS "originalLanguage",
        i.season, i.episode, extract(year FROM i.air_date)::int AS year,
        i.runtime_minutes AS minutes, i.image_path AS "imagePath"
      FROM item i JOIN universe u ON u.id = i.universe_id
      WHERE ${scope} AND NOT EXISTS (SELECT 1 FROM vote v WHERE ${mine})
      ORDER BY md5(${`${userId}:${orbitId}:`} || i.id::text)
      LIMIT ${BATCH}`,
    db.$queryRaw<{ total: number; voted: number }[]>`
      SELECT count(*)::int AS total, count(v.item_id)::int AS voted
      FROM item i JOIN universe u ON u.id = i.universe_id LEFT JOIN vote v ON ${mine}
      WHERE ${scope}`,
  ])
  return {
    ...counts[0]!,
    cards: rows.map((row) => ({
      id: row.id,
      ...presentTexts(row),
      season: row.season,
      episode: row.episode,
      year: row.year,
      minutes: row.minutes,
      image: imageUrl(row.imagePath),
    })),
  }
}

export type Deck = Awaited<ReturnType<typeof getDeck>>
export type DeckCard = Deck['cards'][number]
