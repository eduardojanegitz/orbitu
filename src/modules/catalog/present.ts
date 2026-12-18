/** Endereço da imagem no TMDB. Tamanho fixo, sem recorte nem filtro. */
export const imageUrl = (path: string | null, width: 300 | 780 = 780) =>
  path ? `https://image.tmdb.org/t/p/w${width}${path}` : null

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
