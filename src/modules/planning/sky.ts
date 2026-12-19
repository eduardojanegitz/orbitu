import type { getMatches } from '@/modules/discovery/matches'

type Match = Awaited<ReturnType<typeof getMatches>>[number]
type Point = { x: number; y: number }

export const SKY_WIDTH = 350
/** Fileiras de 5 e de 4, alternadas. Cada bloco acomoda 27 episódios. */
const ROWS = [5, 4, 5, 4, 5, 4]
const PER_BLOCK = ROWS.reduce((a, b) => a + b)
const ROW = 68
/** Onde ficam os planetas, abaixo da última fileira. */
const HORIZON = 92
/** Em tela de 320 px, isto ainda dá 44 px de alvo para cada estrela. */
export const MIN_DISTANCE = 57

/** Entre 0 e 1, sempre igual para o mesmo número. */
export const noise = (n: number) => {
  n = Math.imul(n ^ (n >>> 15), 2246822519)
  n = Math.imul(n ^ (n >>> 13), 3266489917)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

const blockOf = (episode: number) => Math.floor((Math.max(1, episode) - 1) / PER_BLOCK)

/**
 * Os lugares de uma temporada. Dependem só do número dela e do episódio: um match novo não move
 * os outros, e o lugar não conta quando o match aconteceu.
 */
function placesOf(season: number, blocks: number) {
  const places: Point[] = []
  for (let block = 0; block < blocks; block++) {
    const spots: Point[] = []
    ROWS.forEach((count, row) => {
      for (let col = 0; col < count; col++) {
        const seed = season * 7919 + block * 1009 + row * 10 + col
        const at = (strength: number, turn: number) => ({
          x: (count === 5 ? 40 : 73.75) + col * 67.5 + (noise(seed + turn) - 0.5) * 18 * strength,
          y:
            40 +
            (block * ROWS.length + row) * ROW +
            (noise(seed + turn + 5e4) - 0.5) * 30 * strength,
        })
        // Tenta desvios cada vez menores até ficar longe o bastante dos vizinhos.
        let turn = 0
        let spot = at(1, 0)
        const near = (a: Point) => (b: Point) => Math.hypot(a.x - b.x, a.y - b.y) < MIN_DISTANCE
        while (turn < 12 && [...places, ...spots].some(near(spot)))
          spot = at(1 - ++turn / 12, turn * 1e5)
        spots.push(spot)
      }
    })
    // Embaralha, para episódios seguidos não ficarem enfileirados.
    const order = spots.map((spot, i) => ({ spot, key: noise(season * 104729 + block * 997 + i) }))
    places.push(...order.sort((a, b) => a.key - b.key).map(({ spot }) => spot))
  }
  return places
}

/** Liga cada estrela à vizinha mais próxima que já está no desenho, sem deixar nenhuma solta. */
function connect(points: Point[]) {
  const lines: [Point, Point][] = []
  const joined = points.slice(0, 1)
  const left = points.slice(1)
  while (left.length) {
    let best = { from: joined[0]!, to: left[0]!, distance: Infinity }
    for (const from of joined)
      for (const to of left) {
        const distance = Math.hypot(from.x - to.x, from.y - to.y)
        if (distance < best.distance) best = { from, to, distance }
      }
    lines.push([best.from, best.to])
    joined.push(best.to)
    left.splice(left.indexOf(best.to), 1)
  }
  return lines
}

const round = (n: number) => Math.round(n * 10) / 10

/**
 * O resumo e a constelação de uma temporada. Sai tudo de matches, que os dois já veem: nenhum
 * número daqui depende de voto.
 */
export function buildSky(matches: Match[], wanted?: number) {
  const placed = matches.filter((m) => m.season !== null && m.episode !== null)
  const active = matches.filter((m) => m.active)
  const bySeason = Map.groupBy(
    active.filter((m) => m.season !== null),
    (m) => m.season!,
  )
  const seasons = [...new Set(placed.map((m) => m.season!))].sort((a, b) => a - b)
  const count = (season: number) => bySeason.get(season)?.length ?? 0
  const ranked = seasons.toSorted((a, b) => count(b) - count(a) || a - b)
  const richest =
    ranked.length > 1 && count(ranked[0]!) > count(ranked[1]!) ? ranked[0]! : undefined
  const season = seasons.find((n) => n === wanted) ?? ranked[0]
  const here = placed.filter((m) => m.season === season).toSorted((a, b) => a.episode! - b.episode!)
  const blocks = Math.max(1, ...here.map((m) => blockOf(m.episode!) + 1))
  const places = season === undefined ? [] : placesOf(season, blocks)
  const stars = here.map((match) => {
    const { x, y } = places[Math.max(1, match.episode!) - 1]!
    return { ...match, x: round(x), y: round(y) }
  })
  return {
    summary: {
      matches: active.length,
      seen: active.filter((m) => m.experience === 'COMPLETED').length,
      richest,
    },
    seasons,
    season,
    height: blocks * ROWS.length * ROW + HORIZON,
    stars,
    lines: connect(stars.filter((star) => star.active)).map(([a, b]) => [a.x, a.y, b.x, b.y]),
  }
}
export type Sky = ReturnType<typeof buildSky>
