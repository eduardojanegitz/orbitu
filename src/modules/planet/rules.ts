import { z } from 'zod'
import { COLORS, SURFACES, type Piece, type PlanetLook } from '@/ui/planet-names'

// Compartilhado entre tela e servidor: sem segredos nem acesso ao banco.
/** Na ordem do álbum. Cada conquista dá uma peça. */
export const PIECES = {
  takeoff: 'ring',
  contact: 'moon',
  done: 'flag',
  handful: 'double',
  fullSky: 'dust',
  marathon: 'comet',
  season: 'seal',
  universe: 'crown',
} as const satisfies Record<string, Piece>
export type AchievementKey = keyof typeof PIECES
export const ACHIEVEMENTS = Object.keys(PIECES) as AchievementKey[]

/** Ocupam a cintura do planeta, um de cada vez. */
const BELT: readonly AchievementKey[] = ['takeoff', 'handful', 'universe']
/** As peças que saem quando esta entra. */
export const rivals = (key: AchievementKey) =>
  BELT.includes(key) ? BELT.filter((other) => other !== key) : []

type Counts = { matches: number; active: number; completed: number }

/** O que a dupla já cumpriu. Cada regra só cresce: passar do número também vale. */
export const metTogether = ({ matches, active, completed }: Counts): AchievementKey[] => [
  'takeoff',
  ...(matches >= 1 ? (['contact'] as const) : []),
  ...(completed >= 1 ? (['done'] as const) : []),
  ...(active >= 5 ? (['handful'] as const) : []),
  ...(active >= 25 ? (['fullSky'] as const) : []),
  ...(completed >= 10 ? (['marathon'] as const) : []),
]

/** Enquanto a pessoa não escolhe, o planeta sai do id dela: sempre o mesmo, em qualquer aparelho. */
export function lookOf(userId: string, surface: string | null, color: string | null): PlanetLook {
  let hash = 7
  for (const char of userId) hash = (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0
  return {
    surface: SURFACES.find((name) => name === surface) ?? SURFACES[hash % SURFACES.length]!,
    color: COLORS.find((name) => name === color) ?? COLORS[(hash >>> 8) % COLORS.length]!,
  }
}

const key = z.enum(ACHIEVEMENTS)
export const planetSchema = z.union([
  z.strictObject({ surface: z.enum(SURFACES), color: z.enum(COLORS) }),
  z.strictObject({ key, worn: z.boolean() }),
  z.strictObject({ seen: z.array(key).min(1).max(ACHIEVEMENTS.length) }),
])
export type PlanetChange = z.infer<typeof planetSchema>
