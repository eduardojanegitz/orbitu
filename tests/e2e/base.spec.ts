import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

// Qualquer erro no console, inclusive violação de CSP, reprova o teste.
const watchErrors = (page: Page) => {
  const errors: string[] = []
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
  page.on('pageerror', (error) => errors.push(error.message))
  return errors
}
const theme = (page: Page) => page.locator('html').getAttribute('data-theme')

for (const path of ['/', '/design-system'])
  for (const colorScheme of ['light', 'dark'] as const)
    test(`${path} em ${colorScheme}: acessível, sem erros e sem rolagem lateral`, async ({
      page,
    }) => {
      const errors = watchErrors(page)
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
      await page.goto(path)
      expect(await theme(page)).toBe(colorScheme === 'dark' ? 'night' : 'day')
      await expect(
        page
          .getByRole('img', { name: /^Planeta/ })
          .first()
          .locator('svg'),
      ).toBeVisible()
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze()
      expect(results.violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([])
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(overflow).toBe(0)
      expect(errors).toEqual([])
    })

test('tema escolhido vale após recarregar, mesmo contra o sistema', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/')
  await page.getByRole('radio', { name: 'Night' }).check()
  expect(await theme(page)).toBe('night')
  await page.reload()
  await expect(page.getByRole('radio', { name: 'Night' })).toBeChecked()
  expect(await theme(page)).toBe('night')
})

test('o servidor já envia o tema escolhido, sem piscar', async ({ request }) => {
  const html = await (await request.get('/', { headers: { cookie: 'theme=night' } })).text()
  expect(html).toMatch(/<html[^>]*data-theme="night"/)
})

test('diálogo destrutivo fecha com Esc e devolve o foco', async ({ page }) => {
  await page.goto('/design-system')
  const open = page.getByRole('button', { name: 'Encerrar órbita' })
  await open.click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('button', { name: 'Manter órbita' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(open).toBeFocused()
})

test('campo mostra o erro ao sair e o retira ao corrigir', async ({ page }) => {
  await page.goto('/design-system')
  const field = page.getByLabel('Código do convite')
  await field.fill('ORB-12')
  await expect(page.getByText(/Esse código não está completo/)).toBeHidden()
  await field.blur()
  await expect(page.getByText(/Esse código não está completo/)).toBeVisible()
  await field.fill('ORB-7K4M-Q2XP')
  await expect(page.getByText(/Esse código não está completo/)).toBeHidden()
})

test('envia cabeçalhos de segurança e um nonce novo por requisição', async ({ request }) => {
  const csp = async () => (await request.get('/')).headers()['content-security-policy'] ?? ''
  const [first, second] = [await csp(), await csp()]
  expect(first).toContain("frame-ancestors 'none'")
  expect(first).not.toContain('unsafe-eval')
  expect(first.match(/script-src[^;]*/)?.[0]).not.toContain('unsafe-inline')
  expect(first).not.toBe(second)
  const headers = (await request.get('/')).headers()
  expect(headers['x-content-type-options']).toBe('nosniff')
  expect(headers['x-powered-by']).toBeUndefined()
})

test('endereço inexistente responde 404 com saída', async ({ page }) => {
  const response = await page.goto('/nao-existe')
  expect(response?.status()).toBe(404)
  await page.getByRole('link', { name: 'Ir para o início' }).click()
  await expect(page).toHaveURL('/')
})
