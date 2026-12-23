import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const files = readdirSync('src', { recursive: true, encoding: 'utf8' })
  .map((file) => `src/${file.replaceAll('\\', '/')}`)
  .filter((file) => /\.tsx?$/.test(file) && !file.startsWith('src/generated/'))
const using = (pattern: RegExp) => files.filter((file) => pattern.test(readFileSync(file, 'utf8')))

describe('votos no código', () => {
  // O lint cobre o Prisma; aqui, o SQL manual, que ele não enxerga.
  it('só o módulo discovery cita a tabela de votos em SQL', () => {
    const sql = using(/\b(from|join|into|update|table|only)\s+"?(public"?\."?)?vote\b/i)
    expect(sql).toEqual([
      'src/modules/discovery/deck.ts',
      'src/modules/discovery/progress.ts',
      'src/modules/discovery/votes.ts',
    ])
  })

  it('nenhum SQL manual cita a tabela de favoritos', () => {
    expect(using(/\b(from|join|into|update|table|only)\s+"?(public"?\."?)?favorite\b/i)).toEqual([])
  })

  it('SQL montado com texto não é usado', () => {
    expect(using(/\$(queryRaw|executeRaw)Unsafe|Prisma\.raw\(/)).toEqual([])
  })

  it('só os dois pontos conhecidos escrevem no log', () => {
    expect(using(/\bconsole\.|process\.std(out|err)/).sort()).toEqual([
      'src/app/api/health/route.ts',
      'src/platform/log.ts',
    ])
  })

  it('votação e órbitas não registram nada por conta própria', () => {
    expect(using(/\blogError\b/).filter((f) => /discovery|orbits/.test(f))).toEqual([])
  })
})
