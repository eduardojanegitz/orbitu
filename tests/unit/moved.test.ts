import { NextRequest } from 'next/server'
import { afterEach, expect, it, vi } from 'vitest'
import { movedTo, proxy } from '@/proxy'

const site = { VERCEL_ENV: 'production', APP_URL: 'https://orbitu.example' }
afterEach(() => vi.unstubAllEnvs())

it('o endereço antigo leva à mesma página no novo', () => {
  expect(movedTo('antigo.vercel.app', '/convite?a=1', site)).toBe(
    'https://orbitu.example/convite?a=1',
  )
})

it('no endereço certo, fora da produção ou sem configuração, nada muda', () => {
  expect(movedTo('orbitu.example', '/', site)).toBeNull()
  expect(movedTo('ORBITU.example', '/', site)).toBeNull()
  expect(movedTo('antigo.vercel.app', '/', { ...site, VERCEL_ENV: 'preview' })).toBeNull()
  expect(movedTo('localhost:3000', '/', { APP_URL: site.APP_URL })).toBeNull()
  expect(movedTo('antigo.vercel.app', '/', { VERCEL_ENV: 'production' })).toBeNull()
})

it('um caminho estranho não leva a outro site', () => {
  for (const path of ['//evil.example', '/\\evil.example', '/@evil.example'])
    expect(new URL(movedTo('antigo.vercel.app', path, site)!).host).toBe('orbitu.example')
})

it('a página redireciona sem que o navegador guarde para sempre', () => {
  vi.stubEnv('VERCEL_ENV', site.VERCEL_ENV)
  vi.stubEnv('APP_URL', site.APP_URL)
  const at = (host: string) =>
    proxy(new NextRequest(`https://${host}/entrar?error=x`, { headers: { host } }))
  const old = at('antigo.vercel.app')
  expect(old.status).toBe(307)
  expect(old.headers.get('location')).toBe('https://orbitu.example/entrar?error=x')
  expect(at('orbitu.example').headers.get('location')).toBeNull()
})
