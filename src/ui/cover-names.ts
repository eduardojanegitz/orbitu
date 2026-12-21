/** Capas desenhadas dos universos da órbita. O nome fica gravado: não renomeie um publicado. */
export const COVERS = [
  'popcorn',
  'plate',
  'map',
  'book',
  'headphones',
  'gamepad',
  'suitcase',
  'star',
] as const
export type CoverName = (typeof COVERS)[number]

/** Nos itens, a capa vai no lugar do caminho da imagem do TMDB. */
const PREFIX = 'cover:'
export const coverPath = (cover: CoverName) => `${PREFIX}${cover}`
export const coverOf = (image: string | null | undefined): CoverName | null => {
  const name = image?.startsWith(PREFIX) ? image.slice(PREFIX.length) : null
  return (COVERS as readonly string[]).includes(name ?? '') ? (name as CoverName) : null
}
