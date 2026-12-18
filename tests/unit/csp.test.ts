import { expect, it } from 'vitest'
import { buildCsp, realtimeSources } from '@/proxy'

const connect = (env: Record<string, string>) =>
  buildCsp('n', false, realtimeSources(env))
    .split('; ')
    .find((rule) => rule.startsWith('connect-src'))

it('o navegador só pode falar com o Ably quando o tempo real está ligado', () => {
  expect(connect({})).toBe("connect-src 'self'")
  expect(connect({ ABLY_API_KEY: 'x' })).toBe(
    "connect-src 'self' https://main.realtime.ably.net wss://main.realtime.ably.net https://*.ably-realtime.com wss://*.ably-realtime.com",
  )
})
