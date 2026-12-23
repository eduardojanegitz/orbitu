import { describe, expect, it } from 'vitest'
import { arrange, nextPlan, parseView, VIEWS } from '@/modules/planning/ours'

const make = (
  id: string,
  experience: 'PENDING' | 'PLANNED' | 'COMPLETED',
  day = 0,
  active = true,
) => ({
  id,
  title: id,
  titleLanguage: null,
  form: 'episode' as const,
  season: 1,
  episode: 1,
  image: null,
  active,
  experience,
  plan: day ? { startsAt: new Date(Date.UTC(2027, 0, day)), revision: id, remind: false } : null,
})
const matches = [
  make('visto', 'COMPLETED'),
  make('desfeito', 'PENDING', 0, false),
  make('visto e desfeito', 'COMPLETED', 0, false),
  make('depois', 'PLANNED', 9),
  make('novo', 'PENDING'),
  make('logo', 'PLANNED', 2),
  make('antigo', 'PENDING'),
]
const ids = (view?: (typeof VIEWS)[number]) =>
  arrange(matches, new Set(['antigo', 'desfeito']), view).map(({ id }) => id)

describe('a lista Nossos', () => {
  it('traz o próximo plano primeiro e mantém a ordem dos demais', () => {
    expect(ids()).toEqual([
      'logo',
      'depois',
      'novo',
      'antigo',
      'visto',
      'desfeito',
      'visto e desfeito',
    ])
  })

  it('cada filtro mostra o que diz', () => {
    expect(VIEWS.map((view) => ids(view))).toEqual([
      ['novo', 'antigo'],
      ['logo', 'depois'],
      ['visto', 'visto e desfeito'],
      ['antigo', 'desfeito'],
      ['desfeito', 'visto e desfeito'],
    ])
    expect([parseView('planejados'), parseView('outro'), parseView(['inativos'])]).toEqual([
      'planejados',
      undefined,
      undefined,
    ])
  })
})

describe('o próximo plano', () => {
  const at = (day: number) => Date.UTC(2027, 0, day)
  it('é o primeiro que ainda não passou, de um match ativo', () => {
    expect(nextPlan(matches, at(1))?.id).toBe('logo')
    expect(nextPlan(matches, at(3))?.id).toBe('depois')
    expect(nextPlan(matches, at(20))).toBeUndefined()
    expect(nextPlan([make('desfeito', 'PLANNED', 5, false)], at(1))).toBeUndefined()
  })
})
