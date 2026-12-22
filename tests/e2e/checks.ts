import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, type Locator } from '@playwright/test'

/**
 * Safari e Firefox contam como erro o que a própria troca de página interrompeu; o Chrome se cala.
 * O último é um erro que a página velha não chegou a descrever.
 */
const INTERRUPTED = [
  /^(TypeError: )?Load failed$/,
  /NetworkError when attempting to fetch resource/,
  /^Failed to fetch RSC payload .*(Load failed|NetworkError.*|JSHandle@object)$/,
  /^Error in input stream$/,
  /can’t establish a connection to the server at ws:|interrupted while the page was loading/,
  /^JSHandle@object$/,
]

// Com a tela cortada no meio, o Next monta a página de erro dele por um instante, com estilo solto.
const CUT = /^(Error in input stream|(TypeError: )?Load failed)$/
const LOOSE_STYLE = /blocked an inline style|Refused to apply a stylesheet/

/** Qualquer erro no console, inclusive violação de CSP, reprova o teste. */
export const watchErrors = (page: Page) => {
  const engine = page.context().browser()!.browserType().name()
  const errors: string[] = []
  let cut = false
  const add = (text: string) => {
    if (engine !== 'chromium' && INTERRUPTED.some((each) => each.test(text))) {
      if (!CUT.test(text)) return
      cut = true
      // No Safari, a recusa do estilo chega antes do aviso do corte.
      if (LOOSE_STYLE.test(errors.at(-1) ?? '')) errors.pop()
      return
    }
    if (cut && LOOSE_STYLE.test(text)) return
    errors.push(text)
  }
  page.on('console', (message) => message.type() === 'error' && add(message.text()))
  page.on('pageerror', (error) => add(error.message))
  // O Firefox não leva ao console o pedido recusado, que os outros dois levam.
  if (engine === 'firefox')
    page.on('response', (response) => {
      if (response.status() >= 400)
        add(
          `Failed to load resource: the server responded with a status of ${response.status()} (${response.statusText()})`,
        )
    })
  return errors
}

/** A tela vem pronta do servidor e liga depois: só o último toque é guardado até lá, e nenhuma tecla. */
export const awake = (button: Locator) =>
  expect
    .poll(() =>
      button.evaluate((el) => Object.keys(el).some((key) => key.startsWith('__reactProps$'))),
    )
    .toBe(true)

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
  // E já foi redesenhada: com a letra ampliada, é aí que o app vê que a sinopse não cabe.
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  )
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
