import { expect, it } from 'vitest'
import { parseThemePreference, resolveTheme } from '@/ui/theme'

it('trata cookie ausente ou adulterado como automático', () => {
  expect(parseThemePreference(undefined)).toBe('auto')
  expect(parseThemePreference('"><script>')).toBe('auto')
  expect(parseThemePreference('night')).toBe('night')
})

it('só segue o sistema no automático', () => {
  expect(resolveTheme('auto', true)).toBe('night')
  expect(resolveTheme('auto', false)).toBe('day')
  expect(resolveTheme('day', true)).toBe('day')
})
