import { readFileSync } from 'node:fs'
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
/** Uma coleção de filmes inventada, publicada em Filmes: o seletor de universo aparece sempre. */
export const FILMS = [
  'A volta do guarda-chuva',
  'O guarda-chuva contra-ataca',
  'O último guarda-chuva',
]
export const COLLECTION = 'Coleção de teste'
/** A lista pronta de filmes, inventada: 5 comédias e 6 dramas, um deles nos dois gêneros. */
export const PICKS = Array.from({ length: 10 }, (_, i) => ({
  title: `Filme inventado ${i + 1}`,
  tags: i < 4 ? ['comedy'] : i === 4 ? ['comedy', 'drama'] : ['drama'],
}))

/** Antes dos testes no navegador: o universo "friends" do banco de testes, sempre igual. */
export default async function seedCatalog() {
  const db = new Client({ connectionString: testEnv.DATABASE_URL })
  await db.connect()
  const items = `(SELECT i.id FROM item i JOIN universe u ON u.id = i.universe_id WHERE u.slug = 'friends')`
  await db.query(`DELETE FROM vote WHERE item_id IN ${items}`)
  await db.query(`DELETE FROM match WHERE item_id IN ${items}`)
  await db.query(`DELETE FROM item WHERE id IN ${items}`)
  await db.query(
    `INSERT INTO universe (id, slug, kind, source, external_id, original_title, synced_at,
       published_at, category_id)
     VALUES (gen_random_uuid(), 'friends', 'TV_SERIES', 'TMDB', '1668', 'Série de teste', now(),
       now(), (SELECT id FROM category WHERE name = 'Séries'))
     ON CONFLICT (slug) DO UPDATE SET original_title = excluded.original_title,
       synced_at = now(), published_at = now(), category_id = excluded.category_id`,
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
  // Categorias criadas pelos testes do painel saem, e Séries volta a vir antes de Filmes.
  await db.query(
    `DELETE FROM category c WHERE name NOT IN ('Séries', 'Filmes')
       AND NOT EXISTS (SELECT 1 FROM universe u WHERE u.category_id = c.id)`,
  )
  await db.query(
    `UPDATE category SET position = CASE name WHEN 'Séries' THEN -2 ELSE -1 END
     WHERE name IN ('Séries', 'Filmes')`,
  )
  // Universos publicados pelos testes de integração, no mesmo banco, saem do seletor.
  await db.query(
    `UPDATE universe SET published_at = NULL WHERE slug NOT IN ('friends', 'collection-teste', 'filmes', 'viagens', 'programas', 'jogos')`,
  )
  const films = `(SELECT i.id FROM item i JOIN universe u ON u.id = i.universe_id WHERE u.slug = 'collection-teste')`
  await db.query(`DELETE FROM vote WHERE item_id IN ${films}`)
  await db.query(`DELETE FROM match WHERE item_id IN ${films}`)
  await db.query(`DELETE FROM item WHERE id IN ${films}`)
  await db.query(
    `INSERT INTO universe (id, slug, kind, source, external_id, original_title, synced_at,
       published_at, category_id)
     VALUES (gen_random_uuid(), 'collection-teste', 'MOVIE_COLLECTION', 'TMDB', '999001', $1, now(),
       now(), (SELECT id FROM category WHERE name = 'Filmes'))
     ON CONFLICT (slug) DO UPDATE SET original_title = excluded.original_title,
       synced_at = now(), published_at = now(), category_id = excluded.category_id`,
    [COLLECTION],
  )
  for (const [i, title] of FILMS.entries())
    await db.query(
      `INSERT INTO item (id, universe_id, external_id, title, original_title, overview,
         original_overview, original_language, air_date, runtime_minutes, image_path, updated_at)
       SELECT gen_random_uuid(), id, $1, $2, $2, $3, $3, 'pt', $4, 100, $5, now()
       FROM universe WHERE slug = 'collection-teste'`,
      [`filme-${i}`, title, `Sinopse inventada: ${title}.`, `200${i}-06-01`, `/filme-${i}.jpg`],
    )
  const picks = `(SELECT i.id FROM item i JOIN universe u ON u.id = i.universe_id WHERE u.slug = 'filmes')`
  await db.query(`DELETE FROM vote WHERE item_id IN ${picks}`)
  await db.query(`DELETE FROM match WHERE item_id IN ${picks}`)
  await db.query(`DELETE FROM item WHERE id IN ${picks}`)
  await db.query(
    `INSERT INTO universe (id, slug, kind, source, external_id, original_title, title, synced_at,
       published_at, category_id)
     VALUES (gen_random_uuid(), 'filmes', 'MOVIE_PICKS', 'TMDB', 'filmes', 'Filmes', 'Filmes', now(),
       now(), (SELECT id FROM category WHERE name = 'Filmes'))
     ON CONFLICT (slug) DO UPDATE SET synced_at = now(), published_at = now(),
       category_id = excluded.category_id`,
  )
  for (const [i, { title, tags }] of PICKS.entries())
    await db.query(
      `INSERT INTO item (id, universe_id, external_id, title, original_title, overview,
         original_language, air_date, runtime_minutes, image_path, tags, updated_at)
       SELECT gen_random_uuid(), id, $1, $2, $2, $3, 'pt', '2010-06-01', 95, $4, $5, now()
       FROM universe WHERE slug = 'filmes'`,
      [`lista-${i}`, title, `Sinopse inventada: ${title}.`, `/lista-${i}.jpg`, tags],
    )
  await seedReady(db, 'viagens', 'TRIPS', 'Viagens', 'trips')
  await seedReady(db, 'programas', 'OUTINGS', 'Programas', 'outings')
  await seedReady(db, 'jogos', 'GAMES', 'Jogos', 'games')
  await db.end()
}

/** As listas escritas por nós, com o conteúdo de verdade: é nosso, e não de terceiros. */
async function seedReady(db: Client, slug: string, kind: string, title: string, file: string) {
  const old = `(SELECT i.id FROM item i JOIN universe u ON u.id = i.universe_id WHERE u.slug = '${slug}')`
  await db.query(`DELETE FROM vote WHERE item_id IN ${old}`)
  await db.query(`DELETE FROM match WHERE item_id IN ${old}`)
  await db.query(`DELETE FROM item WHERE id IN ${old}`)
  await db.query(
    `INSERT INTO universe (id, slug, kind, source, external_id, original_title, title, synced_at,
       published_at)
     VALUES (gen_random_uuid(), $1, $2::universe_kind, 'ORBITU', $1, $3, $3, now(), now())
     ON CONFLICT (slug) DO UPDATE SET synced_at = now(), published_at = now()`,
    [slug, kind, title],
  )
  type Row = { id: string; title: string; phrase: string; cover: string; tags: string[] }
  const list = JSON.parse(readFileSync(`src/modules/catalog/ready/${file}.json`, 'utf8')) as Row[]
  for (const row of list)
    await db.query(
      `INSERT INTO item (id, universe_id, external_id, title, original_title, overview,
         original_language, image_path, tags, updated_at)
       SELECT gen_random_uuid(), id, $1, $2, $2, $3, 'pt', $4, $5, now()
       FROM universe WHERE slug = $6`,
      [row.id, row.title, row.phrase, `cover:${row.cover}`, row.tags, slug],
    )
}
