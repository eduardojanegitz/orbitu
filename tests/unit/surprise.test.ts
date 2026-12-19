import { describe, expect, it } from 'vitest'
import { drawFrom, WHEEL } from '@/modules/planning/surprise'

const pool = (count: number) => Array.from({ length: count }, (_, i) => ({ id: `m${i}` }))

describe('sorteio', () => {
  it('em 10 mil sorteios, todos têm a mesma chance, e a roda também não entrega o lugar', () => {
    const size = 10
    const all = pool(size)
    const picks = new Map<string, number>()
    const places = new Map<number, number>()
    const add = <T>(map: Map<T, number>, key: T) => map.set(key, (map.get(key) ?? 0) + 1)
    for (let i = 0; i < 10_000; i++) {
      const { pick, wheel } = drawFrom(all, [])!
      add(picks, pick.id)
      add(places, wheel.indexOf(pick))
    }
    const chi = (map: Map<unknown, number>, groups: number) => {
      expect(map.size).toBe(groups)
      const expected = 10_000 / groups
      return [...map.values()].reduce((sum, n) => sum + (n - expected) ** 2 / expected, 0)
    }
    // Qui-quadrado com 9 e 7 graus de liberdade: passar disto por acaso é 1 em 1 milhão.
    expect(chi(picks, size)).toBeLessThan(46)
    expect(chi(places, WHEEL)).toBeLessThan(42)
  })

  it('ninguém repete até todos saírem, e nunca sai o mesmo duas vezes seguidas', () => {
    for (const size of [2, 3, 12]) {
      const all = pool(size)
      let drawn: string[] = []
      let last: string | undefined
      for (let round = 0; round < 20; round++) {
        const out: string[] = []
        for (let i = 0; i < size; i++) {
          const { pick, restarted } = drawFrom(all, drawn)!
          expect(restarted).toBe(round > 0 && i === 0)
          expect(pick.id).not.toBe(last)
          drawn = restarted ? [pick.id] : [...drawn, pick.id]
          last = pick.id
          out.push(pick.id)
        }
        expect(new Set(out).size).toBe(size)
      }
    }
  })

  it('a roda tem até 8 nomes diferentes, com o sorteado entre eles', () => {
    for (const size of [1, 5, 40]) {
      const { pick, wheel } = drawFrom(pool(size), [])!
      expect(wheel).toContain(pick)
      expect(new Set(wheel).size).toBe(Math.min(size, WHEEL))
      expect(wheel).toHaveLength(Math.min(size, WHEEL))
    }
    expect(drawFrom([], [])).toBeNull()
  })

  it('o que já saiu e não existe mais não atrapalha', () => {
    expect(drawFrom(pool(1), ['sumiu'])!.restarted).toBe(false)
    expect(drawFrom(pool(1), ['m0'])!.pick.id).toBe('m0')
  })
})
