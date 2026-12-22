import { expect, it } from 'vitest'
import { readEnv } from '@/platform/env'

const base = {
  APP_URL: 'http://localhost:3000',
  DATABASE_URL: 'postgresql://user:pass@localhost:5433/db',
  BETTER_AUTH_SECRET: 'x'.repeat(32),
}

it('aceita o mínimo e trata vazio como ausente', () => {
  const env = readEnv({ ...base, GOOGLE_CLIENT_ID: '', EMAIL_TRANSPORT: '' })
  expect(env.GOOGLE_CLIENT_ID).toBeUndefined()
  expect(env.EMAIL_TRANSPORT).toBeUndefined()
})

it('sem configuração, a entrada fica fechada e com os limites do plano gratuito', () => {
  const standard = { SIGNUP_MODE: 'invite', SIGNUP_DAILY_MAX: 5, EMAIL_DAILY_MAX: 100 }
  expect(readEnv(base)).toMatchObject(standard)
  expect(readEnv({ ...base, SIGNUP_MODE: '', SIGNUP_DAILY_MAX: '' })).toMatchObject(standard)
  expect(readEnv({ ...base, SIGNUP_MODE: 'open' }).SIGNUP_MODE).toBe('open')
})

it('cita a variável inválida sem revelar o valor', () => {
  const read = () => readEnv({ ...base, DATABASE_URL: 'https://segredo.example' })
  expect(read).toThrow('DATABASE_URL')
  expect(read).not.toThrow(/segredo/)
})

it.each([
  ['BETTER_AUTH_SECRET', { BETTER_AUTH_SECRET: 'curto' }],
  ['GOOGLE_CLIENT_SECRET', { GOOGLE_CLIENT_ID: 'id' }],
  ['RESEND_API_KEY, EMAIL_FROM', { EMAIL_TRANSPORT: 'resend' }],
  ['ABLY_API_KEY', { ABLY_API_KEY: 'sem-segredo' }],
  ['SCHEDULER_SECRET', { SCHEDULER_URL: 'https://agendador.example' }],
  ['SCHEDULER_URL', { SCHEDULER_SECRET: 'x'.repeat(32) }],
  [
    'SCHEDULER_URL',
    {
      SCHEDULER_URL: 'http://agendador.example',
      SCHEDULER_SECRET: 'x'.repeat(32),
      VERCEL: '1',
      APP_URL: 'https://orbitu.example',
      CRON_SECRET: 'x'.repeat(32),
    },
  ],
  ['SIGNUP_MODE', { SIGNUP_MODE: 'aberto' }],
  ['SEARCH_INDEXING', { SEARCH_INDEXING: 'sim' }],
  ['CONTACT_EMAIL', { CONTACT_EMAIL: 'sem-arroba' }],
  ['SIGNUP_DAILY_MAX', { SIGNUP_DAILY_MAX: 'muitas' }],
  ['VAPID_PRIVATE_KEY', { VAPID_PRIVATE_KEY: 'curta' }],
  [
    'ABLY_TEST_PORT, PUSH_TEST_PORT',
    {
      ABLY_TEST_PORT: '3199',
      PUSH_TEST_PORT: '3199',
      VERCEL: '1',
      APP_URL: 'https://orbitu.example',
      CRON_SECRET: 'x'.repeat(32),
    },
  ],
  ['EMAIL_TRANSPORT, APP_URL', { EMAIL_TRANSPORT: 'capture', VERCEL: '1' }],
])('recusa configuração insegura ou incompleta: %s', (names, extra) => {
  expect(() => readEnv({ ...base, ...extra })).toThrow(names)
})
