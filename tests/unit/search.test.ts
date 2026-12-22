import { globSync, readFileSync } from 'node:fs'
import { afterEach, expect, it, vi } from 'vitest'
import { searchable } from '@/platform/search'

afterEach(() => vi.unstubAllEnvs())
const base = {
  APP_URL: 'https://orbitu.test',
  DATABASE_URL: 'postgresql://a:b@localhost/c',
  BETTER_AUTH_SECRET: 'x'.repeat(32),
}
const withIndexing = (value: string) => {
  for (const [name, content] of Object.entries({ ...base, SEARCH_INDEXING: value }))
    vi.stubEnv(name, content)
  return searchable('/termos')
}

it('só libera os buscadores quando a variável está ligada', () => {
  expect(withIndexing('')).toEqual({})
  expect(withIndexing('off')).toEqual({})
  expect(withIndexing('on')).toEqual({
    robots: { index: true, follow: true },
    alternates: { canonical: '/termos' },
  })
})

it('só as quatro páginas públicas podem entrar nos buscadores', () => {
  const pages = globSync('src/app/**/*.tsx')
    .filter((file) => /searchable\(|robots:/.test(readFileSync(file, 'utf8')))
    .map((file) => file.replaceAll('\\', '/'))
  expect(pages.sort()).toEqual([
    'src/app/creditos/page.tsx',
    'src/app/layout.tsx',
    'src/app/page.tsx',
    'src/app/privacidade/page.tsx',
    'src/app/termos/page.tsx',
  ])
})
