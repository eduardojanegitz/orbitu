import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { percentOf } from '@/modules/staff/health'
import { hideSmall, roughly } from '@/modules/staff/metrics'

describe('números do painel', () => {
  it('de 0 a 9 vira "menos de 10", zero incluído', () => {
    expect([0, 1, 9, 10, 57].map(hideSmall)).toEqual([null, null, null, 10, 57])
  })

  it('totais de agora em dezenas', () => {
    expect([0, 9, 10, 14, 15, 96].map(roughly)).toEqual([null, null, 10, 10, 20, 100])
  })

  it('consumo em dezenas de por cento, sem passar de 100', () => {
    expect(percentOf(3, 100)).toBe(0)
    expect(percentOf(79, 100)).toBe(70)
    expect(percentOf(80, 100)).toBe(80)
    expect(percentOf(250, 100)).toBe(100)
  })

  it('métricas e saúde não citam votos nem favoritos', () => {
    for (const file of ['src/modules/staff/metrics.ts', 'src/modules/staff/health.ts'])
      expect(readFileSync(file, 'utf8'), file).not.toMatch(/\bvote|favorite/i)
  })
})
