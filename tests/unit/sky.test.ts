import { describe, expect, it } from 'vitest'
import { buildSky, MIN_DISTANCE, SKY_WIDTH } from '@/modules/planning/sky'

type Match = Parameters<typeof buildSky>[0][number]
const match = (season: number, episode: number, rest: Partial<Match> = {}): Match => ({
  id: `${season}-${episode}`,
  title: `Episódio ${episode}`,
  titleLanguage: null,
  form: 'episode' as const,
  season,
  episode,
  image: null,
  active: true,
  experience: 'PENDING',
  plan: null,
  ...rest,
})
const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1)
const places = (sky: ReturnType<typeof buildSky>) =>
  Object.fromEntries(sky.stars.map(({ id, x, y }) => [id, `${x} ${y}`]))

describe('céu da órbita', () => {
  it('uma estrela nova não muda as outras de lugar, em nenhuma ordem de chegada', () => {
    const all = range(60).map((episode) => match(4, episode))
    const final = places(buildSky(all, 4))
    // De trás para a frente e salteado: a ordem dos matches não pode aparecer no desenho.
    for (const order of [all, all.toReversed(), all.toSorted((a, b) => (a.id < b.id ? 1 : -1))])
      for (const size of [1, 5, 27, 28, 60])
        expect(final).toMatchObject(places(buildSky(order.slice(0, size), 4)))
    expect(buildSky(all.toReversed(), 4)).toEqual(buildSky(all, 4))
  })

  it('cabe no quadro, e nenhuma estrela encosta na vizinha', () => {
    for (const season of range(80)) {
      const { stars, height } = buildSky(
        range(54).map((episode) => match(season, episode)),
        season,
      )
      for (const [i, a] of stars.entries()) {
        expect(a.x).toBeGreaterThanOrEqual(28)
        expect(a.x).toBeLessThanOrEqual(SKY_WIDTH - 28)
        expect(a.y).toBeGreaterThanOrEqual(22)
        expect(a.y).toBeLessThanOrEqual(height - 95)
        for (const b of stars.slice(0, i))
          expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(MIN_DISTANCE - 0.2)
      }
    }
  })

  it('cada temporada tem o próprio desenho', () => {
    const of = (season: number) =>
      JSON.stringify(
        buildSky(
          range(10).map((episode) => match(season, episode)),
          season,
        ).stars.map(({ x, y }) => [x, y]),
      )
    expect(new Set(range(20).map(of)).size).toBe(20)
  })

  it('liga todas as ativas, e deixa a desfeita no lugar, sem linha', () => {
    const list = range(6).map((episode) => match(1, episode, { active: episode !== 3 }))
    const { stars, lines } = buildSky(list)
    const ended = stars.find((star) => !star.active)!
    expect(stars).toHaveLength(6)
    expect(lines).toHaveLength(4)
    expect(lines.flatMap(([a, b, c, d]) => [`${a} ${b}`, `${c} ${d}`])).not.toContain(
      `${ended.x} ${ended.y}`,
    )
    expect(places(buildSky(list))).toEqual(places(buildSky(range(6).map((e) => match(1, e)))))
  })

  it('o resumo conta só matches ativos, e não escolhe campeã em empate', () => {
    const done = { experience: 'COMPLETED' } as const
    const list = [match(1, 1, done), match(2, 1), match(2, 2), match(3, 1, { active: false })]
    expect(buildSky(list)).toMatchObject({
      summary: { matches: 3, seen: 1, richest: 2 },
      seasons: [1, 2, 3],
      season: 2,
    })
    expect(buildSky(list.slice(0, 2)).summary.richest).toBeUndefined()
    expect(buildSky([match(1, 1)]).summary.richest).toBeUndefined()
    expect(buildSky(list, 3).season).toBe(3)
    expect(buildSky(list, 99).season).toBe(2)
    expect(buildSky([])).toMatchObject({ season: undefined, stars: [], lines: [] })
  })
})
