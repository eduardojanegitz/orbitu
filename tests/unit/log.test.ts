import { afterEach, expect, it, vi } from 'vitest'
import { guardConsole, logError } from '@/platform/log'

const original = console.error
afterEach(() => void (console.error = original))

it('o console de produção não repete a mensagem do erro, só onde ele aconteceu', () => {
  const lines: string[] = []
  console.error = vi.fn((...args: unknown[]) => void lines.push(args.map(String).join(' ')))
  guardConsole()
  const error = Object.assign(new Error('value: "VOTO-SECRETO"\npara lia@example.com'), {
    code: 'P2007',
    meta: { message: 'VOTO-SECRETO' },
  })
  error.name = 'PrismaClientKnownRequestError'
  console.error('⨯', error)
  logError('falha de lia@example.com', error)
  console.error('aviso solto para lia@example.com')
  expect(lines).toHaveLength(3)
  expect(lines.join()).not.toMatch(/VOTO-SECRETO|lia@example/)
  expect(JSON.parse(lines[0]!)).toMatchObject({
    kind: 'PrismaClientKnownRequestError',
    code: 'P2007',
    at: expect.arrayContaining([expect.stringContaining('log.test.ts')]),
  })
  expect(JSON.parse(lines[1]!)).toMatchObject({ kind: 'PrismaClientKnownRequestError' })
})
