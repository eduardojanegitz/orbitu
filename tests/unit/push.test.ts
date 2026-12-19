import { afterEach, expect, it, vi } from 'vitest'
import { isPushEndpoint } from '@/platform/push'

for (const [name, value] of Object.entries({
  APP_URL: 'http://localhost:3000',
  DATABASE_URL: 'postgresql://user:pass@localhost:5433/db',
  BETTER_AUTH_SECRET: 'x'.repeat(32),
}))
  process.env[name] = value
afterEach(() => vi.unstubAllEnvs())

it.each([
  'https://fcm.googleapis.com/fcm/send/abc',
  'https://updates.push.services.mozilla.com/wpush/v2/abc',
  'https://web.push.apple.com/abc',
  'https://wns2-par02p.notify.windows.com/w/?token=abc',
])('aceita os serviços de push dos navegadores: %s', (endpoint) => {
  expect(isPushEndpoint(endpoint)).toBe(true)
})

// O servidor faz um pedido a este endereço: qualquer outro destino alcançaria redes internas.
it.each([
  'http://fcm.googleapis.com/x',
  'https://fcm.googleapis.com:8443/x',
  'https://a:b@fcm.googleapis.com/x',
  'https://fcm.googleapis.com.exemplo.com/x',
  'https://exemplo.com/fcm.googleapis.com',
  'https://evilpush.apple.com/x',
  'https://169.254.169.254/latest/meta-data',
  'http://localhost:3199/push/x',
  'file:///etc/passwd',
  '',
])('recusa qualquer outro destino: %s', (endpoint) => {
  expect(isPushEndpoint(endpoint)).toBe(false)
})

it('o serviço falso só vale na porta dos testes', () => {
  vi.stubEnv('PUSH_TEST_PORT', '3199')
  expect(isPushEndpoint('http://localhost:3199/push/x')).toBe(true)
  expect(isPushEndpoint('http://localhost:5433/')).toBe(false)
})
