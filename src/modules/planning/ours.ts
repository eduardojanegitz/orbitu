import type { getMatches } from '@/modules/discovery/matches'

type Match = Awaited<ReturnType<typeof getMatches>>[number]

/** No endereço, em português. */
export const VIEWS = ['pendentes', 'planejados', 'realizados', 'favoritos', 'inativos'] as const
export type View = (typeof VIEWS)[number]

export const parseView = (value: unknown) => VIEWS.find((view) => view === value)

const KEEP: Record<View, (match: Match, favorite: boolean) => boolean> = {
  pendentes: ({ active, experience }) => active && experience === 'PENDING',
  planejados: ({ plan }) => !!plan,
  // O que a dupla já viveu continua aqui, mesmo com o match desfeito.
  realizados: ({ experience }) => experience === 'COMPLETED',
  favoritos: (_, favorite) => favorite,
  inativos: ({ active }) => !active,
}
/** O que vem primeiro no calendário da dupla, de qualquer universo. O que já passou não conta. */
export const nextPlan = (matches: Match[], now: number) =>
  matches
    .filter(({ active, plan }) => active && plan && plan.startsAt.getTime() > now)
    .toSorted((a, b) => a.plan!.startsAt.getTime() - b.plan!.startsAt.getTime())[0]

const RANK = { PLANNED: 0, PENDING: 1, COMPLETED: 2 }

/** O próximo plano primeiro, depois os que faltam marcar e os realizados. Os desfeitos, por último. */
export function arrange(matches: Match[], favorites: ReadonlySet<string>, view?: View) {
  const rank = ({ active, experience }: Match) => (active ? RANK[experience] : 3)
  return matches
    .filter((match) => !view || KEEP[view](match, favorites.has(match.id)))
    .toSorted(
      (a, b) =>
        rank(a) - rank(b) ||
        (a.plan && b.plan ? a.plan.startsAt.getTime() - b.plan.startsAt.getTime() : 0),
    )
}
