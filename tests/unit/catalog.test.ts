import { describe, expect, it } from 'vitest'
import { formOf, imageUrl, presentTexts, tagOf } from '@/modules/catalog/present'

const base = { originalTitle: 'Original', originalOverview: 'Overview', originalLanguage: 'en' }

describe('textos do catálogo', () => {
  it('usa o português quando existe', () => {
    expect(presentTexts({ ...base, title: 'Título', overview: 'Sinopse' })).toEqual({
      title: 'Título',
      titleLanguage: null,
      overview: 'Sinopse',
      overviewLanguage: null,
    })
  })
  it('sem tradução, mostra o original e diz o idioma', () => {
    expect(presentTexts({ ...base, title: null, overview: null })).toEqual({
      title: 'Original',
      titleLanguage: 'en',
      overview: 'Overview',
      overviewLanguage: 'en',
    })
  })
  it('sem sinopse em nenhum idioma, fica vazia', () => {
    expect(
      presentTexts({ ...base, originalOverview: null, title: 'T', overview: null }),
    ).toMatchObject({
      overview: null,
      overviewLanguage: null,
    })
  })
  it('a etiqueta sai do tipo do universo, e não da falta de temporada', () => {
    const whole = { season: null, episode: null }
    expect(tagOf({ form: formOf('SERIES_PICKS'), ...whole }).kind).toBe('series')
    expect(tagOf({ form: formOf('MOVIE_PICKS'), ...whole }).kind).toBe('movie')
    expect(tagOf({ form: formOf('LIST'), ...whole }).kind).toBe('own')
    expect(tagOf({ form: formOf('TV_SERIES'), season: 2, episode: 3 })).toEqual({
      kind: 'episode',
      season: 2,
      episode: 3,
    })
  })
  it('monta o endereço da imagem só quando há imagem', () => {
    expect(imageUrl('/a.jpg', 300)).toBe('https://image.tmdb.org/t/p/w300/a.jpg')
    expect(imageUrl(null)).toBeNull()
  })
})
