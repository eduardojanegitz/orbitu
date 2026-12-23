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
/** Só dos universos prontos: quem cria um universo da órbita não os escolhe. */
const READY = [
  'tv',
  'beach',
  'city',
  'mountain',
  'waterfall',
  'historic',
  'pizza',
  'burger',
  'noodles',
  'pot',
  'icecream',
  'sofa',
  'picnic',
  'ticket',
  'board',
  'dice',
  'cards',
] as const
export type CoverName = (typeof COVERS)[number] | (typeof READY)[number]

/** Nos itens, a capa vai no lugar do caminho da imagem do TMDB. */
const PREFIX = 'cover:'
export const coverPath = (cover: CoverName) => `${PREFIX}${cover}`
export const coverOf = (image: string | null | undefined): CoverName | null => {
  const name = image?.startsWith(PREFIX) ? image.slice(PREFIX.length) : null
  return ([...COVERS, ...READY] as readonly string[]).includes(name ?? '')
    ? (name as CoverName)
    : null
}
