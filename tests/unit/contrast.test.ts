import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { auditContrast, contrastRatio } from '@/app/design-system/contrast'

const css = readFileSync('src/ui/styles/tokens.css', 'utf8')

describe('contraste dos tokens', () => {
  it('calcula os extremos conhecidos da WCAG', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21)
    expect(contrastRatio('#FF7656', '#FF7656')).toBe(1)
  })

  it.each(auditContrast(css))('$use passa nos dois temas', ({ day, night, min }) => {
    expect(day.ratio).toBeGreaterThanOrEqual(min)
    expect(night.ratio).toBeGreaterThanOrEqual(min)
  })

  it('lê valores diferentes em cada tema', () => {
    const [text] = auditContrast(css)
    expect(text!.day.bg).not.toBe(text!.night.bg)
  })

  it('preserva a paleta oficial', () => {
    for (const color of ['#F8EFDC', '#B7A1ED', '#FF7656', '#FBCB48', '#282139'])
      expect(css.toUpperCase()).toContain(color)
  })
})
