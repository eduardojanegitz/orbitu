import type { UniverseKind } from '@/generated/prisma/enums'
import { coverPath, type CoverName } from '@/ui/cover-names'
import foods from './ready/foods.json'
import games from './ready/games.json'
import outings from './ready/outings.json'
import trips from './ready/trips.json'
import type { Tag } from './tags'

/**
 * Os universos escritos por nós (ADR 0049). O `id` de cada item fica gravado e pode ter votos: não
 * o mude nem o reaproveite. Mudou um texto? Sincronize o universo no painel depois de publicar.
 */
export const READY = {
  TRIPS: { slug: 'viagens', title: 'Viagens', items: trips },
  FOODS: { slug: 'comidas', title: 'Comidas', items: foods },
  OUTINGS: { slug: 'programas', title: 'Programas', items: outings },
  GAMES: { slug: 'jogos', title: 'Jogos', items: games },
} as const
export type ReadyKind = keyof typeof READY
export const isReady = (kind: UniverseKind): kind is ReadyKind => kind in READY

export const readyRows = (kind: ReadyKind) =>
  READY[kind].items.map(({ id, title, phrase, tags, cover }) => ({
    externalId: id,
    title,
    originalTitle: title,
    overview: phrase,
    originalOverview: null,
    originalLanguage: 'pt',
    season: null,
    episode: null,
    airDate: null,
    runtimeMinutes: null,
    imagePath: coverPath(cover as CoverName),
    tags: (tags as Tag[]).toSorted(),
  }))
