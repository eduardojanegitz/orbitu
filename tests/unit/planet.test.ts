import { describe, expect, it } from 'vitest'
import messages from '@/i18n/messages/pt-BR.json'
import {
  ACHIEVEMENTS,
  lookOf,
  metTogether,
  PIECES,
  planetSchema,
  rivals,
} from '@/modules/planet/rules'

describe('regras do planeta', () => {
  it('cada número conta a partir do limite, e não só nele', () => {
    const at = (matches: number, active: number, completed: number) =>
      metTogether({ matches, active, completed })
    expect(at(0, 0, 0)).toEqual(['takeoff'])
    expect(at(1, 0, 0)).toEqual(['takeoff', 'contact'])
    expect(at(5, 4, 0)).not.toContain('handful')
    expect(at(7, 7, 1)).toEqual(['takeoff', 'contact', 'done', 'handful'])
    expect(at(24, 24, 9)).not.toContain('fullSky')
    expect(at(24, 24, 9)).not.toContain('marathon')
    expect(at(30, 30, 11)).toEqual(expect.arrayContaining(['fullSky', 'marathon']))
  })

  it('anéis e asteroides disputam o mesmo lugar; o resto combina', () => {
    expect(rivals('takeoff')).toEqual(['handful', 'universe'])
    expect(rivals('universe')).toEqual(['takeoff', 'handful'])
    for (const key of ['contact', 'done', 'fullSky', 'marathon', 'season'] as const)
      expect(rivals(key)).toEqual([])
    expect(new Set(Object.values(PIECES)).size).toBe(8)
  })

  it('sem escolha, o planeta é sempre o mesmo; valor desconhecido não quebra', () => {
    expect(lookOf('abc', null, null)).toEqual(lookOf('abc', 'triangular', 'neon'))
    expect(lookOf('abc', 'bands', 'cream')).toEqual({ surface: 'bands', color: 'cream' })
    const looks = Array.from({ length: 200 }, () => lookOf(crypto.randomUUID(), null, null))
    expect(new Set(looks.map(({ surface }) => surface)).size).toBe(4)
    expect(new Set(looks.map(({ color }) => color)).size).toBe(4)
  })

  it('a entrada não aceita nada além do previsto', () => {
    for (const wrong of [
      {},
      { surface: 'plain' },
      { surface: 'plain', color: '#fff' },
      { key: 'takeoff', worn: true, userId: 'x' },
      { key: 'inventada', worn: true },
      { seen: [] },
    ])
      expect(planetSchema.safeParse(wrong).success).toBe(false)
  })

  it('nenhum texto conta o que falta, cobra ou pede curtidas', () => {
    expect(JSON.stringify(messages.planet)).not.toMatch(
      /falta|curti|like|%|ranking|sequência|prazo|perde/i,
    )
    expect(Object.keys(messages.planet.achievements)).toEqual(ACHIEVEMENTS)
  })
})
