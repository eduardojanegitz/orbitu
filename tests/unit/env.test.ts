import { expect, it } from 'vitest'
import { readEnv } from '@/platform/env'

it('aceita um endereço de PostgreSQL', () => {
  const DATABASE_URL = 'postgresql://user:pass@localhost:5433/db'
  expect(readEnv({ DATABASE_URL })).toEqual({ DATABASE_URL })
})

it('cita a variável inválida sem revelar o valor', () => {
  const read = () => readEnv({ DATABASE_URL: 'https://segredo.example' })
  expect(read).toThrow('DATABASE_URL')
  expect(read).not.toThrow(/segredo/)
})
