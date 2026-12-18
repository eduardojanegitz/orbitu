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
