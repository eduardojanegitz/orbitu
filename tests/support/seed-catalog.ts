import { Client } from 'pg'
import { testEnv } from './test-env'

/** Episódios inventados: 5 na temporada 1 e 2 na 2, o último sem tradução. */
export const EPISODES = [
  [1, 1, 'O da torradeira falante'],
  [1, 2, 'O do guarda-chuva emprestado'],
  [1, 3, 'O da planta de plástico'],
  [1, 4, 'O do vizinho saxofonista'],
  [1, 5, 'O da lasanha congelada'],
  [2, 1, 'O do elevador parado'],
  [2, 2, null],
] as const
export const UNTRANSLATED = 'The Untranslated One'

/** Antes dos testes no navegador: o universo "friends" do banco de testes, sempre igual. */
export default async function seedCatalog() {
  const db = new Client({ connectionString: testEnv.DATABASE_URL })
  await db.connect()
  const items = `(SELECT i.id FROM item i JOIN universe u ON u.id = i.universe_id WHERE u.slug = 'friends')`
  await db.query(`DELETE FROM vote WHERE item_id IN ${items}`)
  await db.query(`DELETE FROM match WHERE item_id IN ${items}`)
  await db.query(`DELETE FROM item WHERE id IN ${items}`)
  await db.query(
    `INSERT INTO universe (id, slug, kind, source, external_id, original_title)
     VALUES (gen_random_uuid(), 'friends', 'TV_SERIES', 'TMDB', '1668', 'Série de teste')
     ON CONFLICT (slug) DO UPDATE SET original_title = excluded.original_title`,
  )
  for (const [season, episode, title] of EPISODES)
    await db.query(
      `INSERT INTO item (id, universe_id, external_id, title, original_title, overview,
         original_overview, original_language, season, episode, air_date, runtime_minutes, image_path, updated_at)
       SELECT gen_random_uuid(), id, $1, $2, $3, $4, 'A synopsis nobody translated.', 'en', $5, $6,
         '1995-01-01', 22, $7, now() FROM universe WHERE slug = 'friends'`,
      [
        `${season}-${episode}`,
        title,
        title ?? UNTRANSLATED,
        title &&
          `Sinopse inventada: ${title}. ${season === 2 ? 'Uma frase a mais. '.repeat(40) : ''}`,
        season,
        episode,
        `/teste-${season}-${episode}.jpg`,
      ],
    )
  await db.end()
}
