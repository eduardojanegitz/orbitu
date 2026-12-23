import { z } from 'zod'

const BASE = 'https://api.themoviedb.org/3'
const ATTEMPTS = 4

const series = z.object({
  id: z.number(),
  name: z.string(),
  original_name: z.string(),
  original_language: z.string(),
  first_air_date: z.string().nullish(),
  number_of_episodes: z.number().nullish(),
  seasons: z.array(z.object({ season_number: z.number() })),
})
const collection = z.object({
  id: z.number(),
  name: z.string(),
  parts: z.array(
    z.object({
      id: z.number(),
      title: z.string(),
      original_title: z.string(),
      original_language: z.string(),
      overview: z.string().nullish(),
      release_date: z.string().nullish(),
      backdrop_path: z.string().nullish(),
    }),
  ),
})
const movie = z.object({
  id: z.number(),
  overview: z.string().nullish(),
  runtime: z.number().nullish(),
})
const genres = z.array(z.object({ id: z.number() }))
const discovered = z.object({ results: z.array(z.object({ id: z.number() })) })
const movieDetails = z.object({
  id: z.number(),
  title: z.string(),
  original_title: z.string(),
  original_language: z.string(),
  overview: z.string().nullish(),
  release_date: z.string().nullish(),
  runtime: z.number().nullish(),
  backdrop_path: z.string().nullish(),
  genres,
})
const seriesDetails = z.object({
  id: z.number(),
  name: z.string(),
  original_name: z.string(),
  original_language: z.string(),
  overview: z.string().nullish(),
  first_air_date: z.string().nullish(),
  backdrop_path: z.string().nullish(),
  genres,
})
const overviewOnly = z.object({ overview: z.string().nullish() })
const searchTv = z.object({
  results: z.array(
    z.object({ id: z.number(), name: z.string(), first_air_date: z.string().nullish() }),
  ),
})
const searchCollection = z.object({
  results: z.array(z.object({ id: z.number(), name: z.string() })),
})
const season = z.object({
  episodes: z.array(
    z.object({
      id: z.number(),
      name: z.string(),
      overview: z.string(),
      season_number: z.number(),
      episode_number: z.number(),
      air_date: z.string().nullish(),
      runtime: z.number().nullish(),
      still_path: z.string().nullish(),
    }),
  ),
})
const translations = z.object({
  translations: z.array(
    z.object({
      iso_639_1: z.string(),
      iso_3166_1: z.string(),
      data: z.object({ name: z.string().nullish(), overview: z.string().nullish() }),
    }),
  ),
})

export type Episode = z.infer<typeof season>['episodes'][number]
export type Part = z.infer<typeof collection>['parts'][number]
export type MovieDetails = z.infer<typeof movieDetails>
export type SeriesDetails = z.infer<typeof seriesDetails>
export type Translation = { title?: string; overview?: string }

export class TmdbError extends Error {
  constructor(readonly code: number) {
    super(`TMDB respondeu ${code}`)
    this.name = 'TmdbError'
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Só no servidor: o token nunca chega ao navegador. `fetcher` permite responder nos testes. */
export function tmdbClient(token: string, fetcher: typeof fetch = fetch) {
  async function get<T>(path: string, schema: z.ZodType<T>): Promise<T> {
    for (let attempt = 1; ; attempt++) {
      const response = await fetcher(`${BASE}${path}`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        signal: AbortSignal.timeout(10_000),
      })
      // Acima do limite, o TMDB diz quanto esperar.
      if (response.status === 429 && attempt < ATTEMPTS) {
        await sleep(Math.min(Number(response.headers.get('retry-after')) || attempt, 10) * 1000)
        continue
      }
      if (!response.ok) throw new TmdbError(response.status)
      return schema.parse(await response.json())
    }
  }
  return {
    /** Em português: o nome traduzido vem em `name`, o original em `original_name`. */
    series: (id: number) => get(`/tv/${id}?language=pt-BR`, series),
    /** Os filmes da coleção, com título e sinopse em português quando existem. */
    collection: (id: number) => get(`/collection/${id}?language=pt-BR`, collection),
    /** No idioma original: sinopse para quando falta tradução, e duração. */
    movie: (id: number, language: string) => get(`/movie/${id}?language=${language}`, movie),
    /**
     * Os mais conhecidos, medidos pela quantidade de avaliações, 20 por página. Notícias e
     * programas de entrevista ficam de fora: não são algo para escolher e ver a dois.
     */
    known: (type: 'movie' | 'tv', page: number, country?: string) =>
      get(
        `/discover/${type}?language=pt-BR&sort_by=vote_count.desc&include_adult=false&page=${page}` +
          (type === 'tv' ? '&without_genres=10763,10767' : '') +
          (country ? `&with_origin_country=${country}` : ''),
        discovered,
      ).then((r) => r.results.map(({ id }) => id)),
    movieDetails: (id: number) => get(`/movie/${id}?language=pt-BR`, movieDetails),
    seriesDetails: (id: number) => get(`/tv/${id}?language=pt-BR`, seriesDetails),
    /** Sinopse no idioma original, só para quando falta a tradução. */
    originalOverview: (type: 'movie' | 'tv', id: number, language: string) =>
      get(`/${type}/${id}?language=${language}`, overviewOnly).then((r) => r.overview),
    searchTv: (query: string) =>
      get(
        `/search/tv?query=${encodeURIComponent(query)}&language=pt-BR&include_adult=false`,
        searchTv,
      ).then((r) => r.results),
    searchCollection: (query: string) =>
      get(
        `/search/collection?query=${encodeURIComponent(query)}&language=pt-BR&include_adult=false`,
        searchCollection,
      ).then((r) => r.results),
    /** No idioma original: é o que aparece quando falta tradução. */
    season: (id: number, number: number, language: string) =>
      get(`/tv/${id}/season/${number}?language=${language}`, season).then((s) => s.episodes),
    /** Tradução em português do Brasil, se alguém a cadastrou. Texto vazio conta como ausente. */
    async translation(id: number, seasonNumber: number, episode: number): Promise<Translation> {
      const { translations: all } = await get(
        `/tv/${id}/season/${seasonNumber}/episode/${episode}/translations`,
        translations,
      )
      const pt = all.find((t) => t.iso_639_1 === 'pt' && t.iso_3166_1 === 'BR')?.data
      return { title: pt?.name?.trim() || undefined, overview: pt?.overview?.trim() || undefined }
    },
  }
}

export type TmdbClient = ReturnType<typeof tmdbClient>
