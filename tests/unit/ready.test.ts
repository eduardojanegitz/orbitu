import { describe, expect, it } from 'vitest'
import { READY, readyRows, type ReadyKind } from '@/modules/catalog/ready'
import { canSpoil, formOf } from '@/modules/catalog/present'
import { isTag, tagGroup } from '@/modules/catalog/tags'
import { coverOf } from '@/ui/cover-names'

describe.each(Object.keys(READY) as ReadyKind[])('lista %s', (kind) => {
  const rows = readyRows(kind)

  it('tem id e nome únicos, capa e filtro que existem', () => {
    expect(new Set(rows.map(({ externalId }) => externalId)).size).toBe(rows.length)
    expect(new Set(rows.map(({ title }) => title)).size).toBe(rows.length)
    for (const row of rows) {
      expect(row.externalId, row.title).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
      expect(coverOf(row.imagePath), row.title).not.toBeNull()
      expect(row.tags.length, row.title).toBeGreaterThan(0)
      expect(row.tags.every(isTag), row.title).toBe(true)
      // O rótulo do filtro sai do primeiro tema: num universo, todos são do mesmo grupo.
      expect(new Set(rows.flatMap(({ tags }) => tags.map(tagGroup))).size).toBe(1)
    }
  })

  it('não leva preço, horário nem número, que envelhecem', () => {
    for (const { title, overview } of rows) {
      expect(overview, title).toMatch(/^.{8,80}[.?!]$/)
      expect(overview, title).not.toMatch(/\d|R\$/)
    }
  })

  it('nunca é escondida como spoiler', () => {
    expect(canSpoil(formOf(kind))).toBe(false)
    expect(canSpoil(formOf('MOVIE_PICKS'))).toBe(true)
  })
})
