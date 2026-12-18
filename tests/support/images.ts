import type { BrowserContext } from '@playwright/test'

const ART = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 780 439"><rect width="780" height="439" fill="#b7a1ed"/><circle cx="390" cy="220" r="120" fill="#fbcb48"/></svg>`

/** Nenhum teste chama o TMDB. Guarda os cabeçalhos que ele receberia. */
export async function fakeImages(context: BrowserContext) {
  const referers: (string | undefined)[] = []
  await context.route('https://image.tmdb.org/**', (route) => {
    referers.push(route.request().headers().referer)
    return route.fulfill({ contentType: 'image/svg+xml', body: ART })
  })
  return referers
}
