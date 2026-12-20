import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

/** Qualquer erro no console, inclusive violação de CSP, reprova o teste. */
export const watchErrors = (page: Page) => {
  const errors: string[] = []
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
  page.on('pageerror', (error) => errors.push(error.message))
  return errors
}

/** WCAG 2.2 AA automatizável e nenhuma rolagem lateral. */
export async function expectAccessible(page: Page) {
  // Ao trocar de tela, o Next entrega o título um instante depois do conteúdo.
  await expect(page).toHaveTitle(/\S/)
  // A tela já ligou: é quando um texto que não cabe passa a rolar também pelo teclado.
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          [...document.querySelectorAll('button')].filter(
            (each) => !Object.keys(each).some((key) => key.startsWith('__reactProps$')),
          ).length,
      ),
    )
    .toBe(0)
  // No fim da página, a barra fixa do celular está no lugar dela e não cobre nenhum botão.
  const top = await page.evaluate(() => {
    const before = scrollY
    scrollTo(0, document.documentElement.scrollHeight)
    return before
  })
  const analyze = () =>
    new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze()
  let results = await analyze()
  // Em máquina lenta, o título da tela anterior sai depois da espera acima e antes do novo chegar.
  // Uma tela que nunca recebe título continua reprovada aqui.
  if (results.violations.some(({ id }) => id === 'document-title')) {
    await expect(page).toHaveTitle(/\S/)
    results = await analyze()
  }
  await page.evaluate((y) => scrollTo(0, y), top)
  expect(results.violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([])
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBe(0)
}
