import { globSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { isKind, kindOf, SCREENS, screenOf } from '@/platform/screens'

describe('erros de tela', () => {
  it('conhece todas as telas do app', () => {
    const found = globSync('src/app/**/page.tsx')
      .map((file) => file.replaceAll('\\', '/').replace(/^src\/app|\/page\.tsx$|\/\([^)]+\)/g, ''))
      .filter((path) => !path.startsWith('/dev/'))
      .map((path) => path.replace(/\[[^\]]+\]/g, '[id]') || '/')
    expect([...SCREENS].sort()).toEqual([...new Set(found)].sort())
  })

  it('tira todo id do endereço', () => {
    const [a, b] = [crypto.randomUUID(), crypto.randomUUID()]
    expect(screenOf(`/orbitas/${a}/nossos/${b}`)).toBe('/orbitas/[id]/nossos/[id]')
    expect(screenOf('/orbitas/nova')).toBe('/orbitas/nova')
  })

  it('diz só o tipo, nunca a mensagem', () => {
    const named = Object.assign(new Error('segredo da Lia'), { name: 'Lia votou' })
    expect(kindOf(new TypeError('segredo da Lia'))).toBe('TypeError')
    expect(kindOf(named)).toBe('Error')
    expect(kindOf(new Error('Minified React error #418; visit https://react.dev'))).toBe(
      'React #418',
    )
    expect(kindOf(Object.assign(new Error('x'), { digest: '123' }))).toBe('Servidor')
    for (const each of ['TypeError', 'React #418', 'Servidor']) expect(isKind(each)).toBe(true)
    for (const each of ['Lia votou', 'React #4181', '']) expect(isKind(each)).toBe(false)
  })

  it('queda de rede e tela fechada no meio não contam', () => {
    for (const text of ['Load failed', 'Failed to fetch', 'Error in input stream'])
      expect(kindOf(new TypeError(text))).toBeUndefined()
    expect(kindOf(new DOMException('x', 'AbortError'))).toBeUndefined()
    expect(kindOf('texto solto')).toBeUndefined()
  })
})
