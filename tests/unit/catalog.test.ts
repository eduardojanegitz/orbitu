import { describe, expect, it } from 'vitest'
import { imageUrl, presentTexts } from '@/modules/catalog/present'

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
  it('monta o endereço da imagem só quando há imagem', () => {
    expect(imageUrl('/a.jpg', 300)).toBe('https://image.tmdb.org/t/p/w300/a.jpg')
    expect(imageUrl(null)).toBeNull()
  })
})
