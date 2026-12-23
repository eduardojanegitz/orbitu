import { randomInt } from 'node:crypto'
import type { z } from 'zod'
import { currentUniverse } from '@/modules/catalog/choice'
import { getMatches } from '@/modules/discovery/matches'
import type { OrbitAccess } from '@/modules/orbits/access'
import type { drawSchema } from './rules'

type Match = Awaited<ReturnType<typeof getMatches>>[number]
type Filter = { season?: number; again: boolean }

/** Quantos nomes a roda mostra, com o sorteado entre eles. */
export const WHEEL = 8

export const eligible = (matches: Match[], { season, again }: Filter) =>
  matches.filter(
    (match) =>
      match.active &&
      match.experience === (again ? 'COMPLETED' : 'PENDING') &&
      (season === undefined || match.season === season),
  )

const shuffle = <T>(list: readonly T[]) => {
  const all = [...list]
  for (let i = all.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[all[i], all[j]] = [all[j]!, all[i]!]
  }
  return all
}

/**
 * Todos com a mesma chance, e ninguém repete até todos saírem. Na volta seguinte, só o último fica
 * de fora do primeiro sorteio, para não sair duas vezes seguidas.
 */
export function drawFrom<T extends { id: string }>(pool: readonly T[], drawn: readonly string[]) {
  if (!pool.length) return null
  const out = new Set(drawn)
  const left = pool.filter(({ id }) => !out.has(id))
  const last = drawn.at(-1)
  const round = left.length ? left : pool.length > 1 ? pool.filter(({ id }) => id !== last) : pool
  const pick = round[randomInt(round.length)]!
  const others = shuffle(pool.filter(({ id }) => id !== pick.id)).slice(0, WHEEL - 1)
  return { pick, wheel: shuffle([pick, ...others]), restarted: !left.length }
}

/**
 * O resultado nasce aqui, e a animação só o mostra. Sai apenas de matches, que os dois já veem;
 * nada é gravado, e a outra pessoa não fica sabendo.
 */
export async function drawMatch(
  access: OrbitAccess,
  { drawn, ...filter }: z.infer<typeof drawSchema>,
) {
  const universe = await currentUniverse(access)
  const pool = universe ? eligible(await getMatches(access, universe.id), filter) : []
  const result = drawFrom(pool, drawn)
  if (!result) return { count: 0, pick: null, wheel: [], restarted: false }
  const { id, title, titleLanguage, form, season, episode, image } = result.pick
  return {
    count: pool.length,
    pick: { id, title, titleLanguage, form, season, episode, image },
    wheel: result.wheel.map(({ id, title, form, season, episode }) => ({
      id,
      title,
      form,
      season,
      episode,
    })),
    restarted: result.restarted,
  }
}
export type Draw = Awaited<ReturnType<typeof drawMatch>>
