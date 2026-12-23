import type { CurrentUniverse } from '@/modules/catalog/choice'
import type { Tag } from '@/modules/catalog/tags'

/** Séries por episódio filtram por temporada; listas prontas, por gênero (ADR 0049). */
export type Filter = { season?: number; tag?: Tag }

/** O filtro do endereço, só se existir neste universo. Qualquer outro valor vale como nenhum. */
export function readFilter(
  universe: Pick<CurrentUniverse, 'seasons' | 'tags'> | null,
  asked: Record<string, string | string[] | undefined>,
): Filter {
  const season = universe?.seasons.find((number) => number === Number(asked.temporada))
  const tag = universe?.tags.find((name) => name === asked.filtro)
  return { ...(season !== undefined && { season }), ...(tag && { tag }) }
}

export const isFiltered = ({ season, tag }: Filter) => season !== undefined || tag !== undefined
