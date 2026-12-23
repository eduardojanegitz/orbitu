/**
 * Os temas pelos quais se filtra um universo sem temporadas (ADR 0049). Ficam gravados no item:
 * não renomeie um que já está em uso. O nome na tela vem de `discover.tags`.
 */
export const GENRES = [
  'action',
  'adventure',
  'animation',
  'comedy',
  'crime',
  'documentary',
  'drama',
  'family',
  'fantasy',
  'history',
  'horror',
  'kids',
  'music',
  'mystery',
  'reality',
  'romance',
  'scifi',
  'soap',
  'thriller',
  'war',
  'western',
] as const
export type Tag = (typeof GENRES)[number]

/** Os gêneros do TMDB, de filmes e de séries. O que não está aqui não vira filtro. */
const TMDB_GENRES: Record<number, Tag[]> = {
  12: ['adventure'],
  14: ['fantasy'],
  16: ['animation'],
  18: ['drama'],
  27: ['horror'],
  28: ['action'],
  35: ['comedy'],
  36: ['history'],
  37: ['western'],
  53: ['thriller'],
  80: ['crime'],
  99: ['documentary'],
  878: ['scifi'],
  9648: ['mystery'],
  10402: ['music'],
  10749: ['romance'],
  10751: ['family'],
  10752: ['war'],
  10759: ['action', 'adventure'],
  10762: ['kids'],
  10764: ['reality'],
  10765: ['scifi', 'fantasy'],
  10766: ['soap'],
  10768: ['war'],
}

export const tagsOfGenres = (ids: readonly number[]) =>
  [...new Set(ids.flatMap((id) => TMDB_GENRES[id] ?? []))].sort()

export const isTag = (value: unknown): value is Tag =>
  (GENRES as readonly unknown[]).includes(value)
