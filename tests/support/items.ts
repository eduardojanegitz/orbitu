import { getDb } from '@/platform/db'

/** Um universo fictício só deste teste, para arquivos paralelos não se atrapalharem. */
export async function makeItems(count: number) {
  const db = getDb()
  const slug = `teste-${crypto.randomUUID()}`
  const universe = await db.universe.create({
    data: { slug, kind: 'TV_SERIES', source: 'TMDB', externalId: slug, originalTitle: 'Teste' },
  })
  const items = await db.item.createManyAndReturn({
    data: Array.from({ length: count }, (_, i) => ({
      universeId: universe.id,
      externalId: String(i),
      title: `Conteúdo ${slug} ${i}`,
      originalTitle: `Original ${i}`,
      originalLanguage: 'en',
    })),
    select: { id: true, title: true },
  })
  return items.map((item) => ({ id: item.id, title: item.title! }))
}

/** Publica o universo dos itens, como faria o Editor, para o seletor e as telas o encontrarem. */
export async function publishUniverseOf(itemId: string) {
  const db = getDb()
  const { universeId } = await db.item.findUniqueOrThrow({ where: { id: itemId } })
  const category = await db.category.findUniqueOrThrow({ where: { name: 'Séries' } })
  await db.universe.update({
    where: { id: universeId },
    data: { syncedAt: new Date(), publishedAt: new Date(), categoryId: category.id },
  })
  return universeId
}
