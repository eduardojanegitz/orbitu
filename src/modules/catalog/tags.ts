/**
 * Os temas pelos quais se filtra um universo sem temporadas (ADR 0049): gêneros, destinos, jeitos
 * de comer e tipos de programa e de jogo. Ficam gravados no item: não renomeie um que já está em uso. O nome na tela vem de `discover.tags`.
 */
const GENRES = [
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
const PLACES = ['brazil', 'world'] as const
const WAYS = ['order', 'out', 'cook'] as const
const OUTINGS = ['home', 'outside', 'free'] as const
const GAMES = ['table', 'screen'] as const
export const TAGS = [...GENRES, ...PLACES, ...WAYS, ...OUTINGS, ...GAMES] as const
export type Tag = (typeof TAGS)[number]

const has = (list: readonly string[], tag: Tag) => list.includes(tag)
/** O que o filtro separa: muda o rótulo dele. */
export const tagGroup = (tag: Tag) => {
  if (has(PLACES, tag)) return 'place'
  if (has(WAYS, tag)) return 'way'
  if (has(OUTINGS, tag)) return 'outing'
  return has(GAMES, tag) ? 'game' : 'genre'
}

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

export const isTag = (value: unknown): value is Tag => (TAGS as readonly unknown[]).includes(value)
