import { Prisma } from '@/generated/prisma/client'
import type { UniverseKind } from '@/generated/prisma/enums'
import { formOf, imageUrl, presentTexts } from '@/modules/catalog/present'
import type { Tag } from '@/modules/catalog/tags'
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
  kind: UniverseKind
  season: number | null
  episode: number | null
  year: number | null
  minutes: number | null
  imagePath: string | null
}

/**
 * Os próximos cards da pessoa. A ordem vem de um hash da pessoa, da órbita e do item: parece
 * aleatória, é igual em qualquer aparelho e não precisa ser guardada. Num universo da órbita,
 * vale antes a ordem que a dupla montou, igual para os dois (ADR 0039). Como só entram itens sem
 * voto, não há página para errar: votar em um card é o que faz o próximo aparecer.
 * A contagem é só da própria pessoa.
 */
export async function getDeck(
  { orbitId, userId, slot }: OrbitAccess,
  universeId: string,
  { season, tag }: { season?: number; tag?: Tag } = {},
) {
  const db = getDb()
  // O universo já vem conferido por `currentUniverse`; a dona é conferida de novo aqui mesmo assim.
  const scope = Prisma.sql`i.universe_id = ${universeId}::uuid AND i.removed_at IS NULL
    AND EXISTS (SELECT 1 FROM universe u WHERE u.id = i.universe_id
      AND (u.orbit_id IS NULL OR u.orbit_id = ${orbitId}::uuid)) ${
        season === undefined ? Prisma.empty : Prisma.sql`AND i.season = ${season}`
      } ${tag === undefined ? Prisma.empty : Prisma.sql`AND ${tag} = ANY(i.tags)`}`
  const mine = Prisma.sql`v.orbit_id = ${orbitId}::uuid AND v.slot = ${slot}::slot AND v.item_id = i.id`
  const [rows, counts] = await Promise.all([
    db.$queryRaw<Row[]>`
      SELECT i.id, i.title, i.original_title AS "originalTitle", i.overview,
        i.original_overview AS "originalOverview", i.original_language AS "originalLanguage",
        (SELECT u.kind FROM universe u WHERE u.id = i.universe_id) AS kind,
        i.season, i.episode, extract(year FROM i.air_date)::int AS year,
        i.runtime_minutes AS minutes, i.image_path AS "imagePath"
      FROM item i
      WHERE ${scope} AND NOT EXISTS (SELECT 1 FROM vote v WHERE ${mine})
      ORDER BY i.position, md5(${`${userId}:${orbitId}:`} || i.id::text)
      LIMIT ${BATCH}`,
    db.$queryRaw<{ total: number; voted: number }[]>`
      SELECT count(*)::int AS total, count(v.item_id)::int AS voted
      FROM item i LEFT JOIN vote v ON ${mine}
      WHERE ${scope}`,
  ])
  return {
    ...counts[0]!,
    cards: rows.map((row) => ({
      id: row.id,
      ...presentTexts(row),
      form: formOf(row.kind),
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
