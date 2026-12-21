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

type Tagged = { season: number | null; episode: number | null; image: string | null }

/** Os valores da etiqueta do item: episódio, filme ou item de universo da órbita. */
export const tagOf = ({ season, episode, image }: Tagged) => ({
  kind: coverOf(image) ? 'own' : 'catalog',
  season: season ?? 0,
  episode: episode ?? 0,
})
