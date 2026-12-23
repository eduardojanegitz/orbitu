import type { UniverseKind } from '@/generated/prisma/enums'
import { coverOf } from '@/ui/cover-names'

/**
 * Endereço da imagem no TMDB, com tamanho fixo, sem recorte nem filtro. A capa desenhada de um
 * universo da órbita passa como está, e a tela a desenha (ADR 0039).
 */
export const imageUrl = (path: string | null, width: 300 | 780 = 780) =>
  coverOf(path) ? path : path ? `https://image.tmdb.org/t/p/w${width}${path}` : null

type Texts = {
  title: string | null
  originalTitle: string
  overview: string | null
  originalOverview: string | null
  originalLanguage: string
}

/**
 * Português quando existe; senão o original, com o idioma para a tela avisar.
 * Nunca inventa texto: sem sinopse em nenhum idioma, ela fica vazia.
 */
export function presentTexts(item: Texts) {
  const overview = item.overview ?? item.originalOverview
  return {
    title: item.title ?? item.originalTitle,
    titleLanguage: item.title ? null : item.originalLanguage,
    overview,
    overviewLanguage: item.overview || !overview ? null : item.originalLanguage,
  }
}

/** O que o item é para quem lê: muda a etiqueta e as frases que falam dele. */
const FORMS = {
  TV_SERIES: 'episode',
  MOVIE_COLLECTION: 'movie',
  MOVIE_PICKS: 'movie',
  SERIES_PICKS: 'series',
  TRIPS: 'place',
  FOODS: 'food',
  OUTINGS: 'outing',
  GAMES: 'game',
  LIST: 'own',
} as const satisfies Record<UniverseKind, string>
export type ItemForm = (typeof FORMS)[UniverseKind]
export const formOf = (kind: UniverseKind): ItemForm => FORMS[kind]
/** O que escrevemos não tem fim para contar: nunca fica escondido. */
const OPEN: readonly ItemForm[] = ['place', 'food', 'outing', 'game']
export const canSpoil = (form: ItemForm) => !OPEN.includes(form)
/** O item com o tipo do universo, para `formOf`. */
export const withKind = { include: { universe: { select: { kind: true } } } } as const

type Tagged = { form: ItemForm; season: number | null; episode: number | null }

/** Os valores da etiqueta do item. */
export const tagOf = ({ form, season, episode }: Tagged) => ({
  kind: form,
  season: season ?? 0,
  episode: episode ?? 0,
})
