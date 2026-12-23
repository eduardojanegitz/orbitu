import type { UniverseKind } from '@/generated/prisma/enums'

/**
 * As listas prontas (ADR 0049): páginas de 20 do TMDB, com uma parte brasileira garantida, que a
 * lista mundial quase não traz.
 */
export const PICKS = {
  MOVIE_PICKS: { type: 'movie', slug: 'filmes', title: 'Filmes', world: 13, brazil: 2 },
  SERIES_PICKS: { type: 'tv', slug: 'series', title: 'Séries para começar', world: 4, brazil: 1 },
} as const
export type PicksKind = keyof typeof PICKS
export const isPicks = (kind: UniverseKind): kind is PicksKind => kind in PICKS
