import { expect, test, type Page } from '@playwright/test'
import { expectAccessible, watchErrors } from './checks'
import { button, heading, ip, otherDevice, register, signIn } from './journey'

test.use({ extraHTTPHeaders: { 'x-forwarded-for': ip() } })

const FIRST = 'Curtiu? Vai para a direita'
const SECOND = 'Na dúvida? Existe o Talvez'
const THIRD = 'A Estrela quer ver este. E você?'
const SECRET = 'Seus votos são só seus'
const match = (page: Page) => page.getByRole('dialog', { name: 'Deu match!' })
const front = (page: Page) => page.locator('[data-position="0"]')

async function drag(page: Page, x: number, y: number) {
  await expect(page.locator('[data-position="-1"]')).toHaveCount(0)
  const box = (await front(page).boundingBox())!
  const from = { x: box.x + box.width / 2, y: box.y + box.height / 3 }
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(from.x + x / 2, from.y + y / 2, { steps: 4 })
  await page.mouse.move(from.x + x, from.y + y, { steps: 4 })
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBe(0)
  await page.mouse.up()
}

test('quem confirma a conta cai no treino, vota por botões, dá match e cria a órbita', async ({
  page,
}) => {
  const errors = watchErrors(page)
  await register(page)
  await page.goto('/treino')

  const sent: string[] = []
  page.on('request', (request) => request.method() !== 'GET' && sent.push(request.url()))
  await expect(page.getByText('Treino, 1 de 3')).toBeVisible()
  await expect(heading(page, FIRST)).toBeVisible()
  await button(page, 'Não curtir').click()
  await expect(heading(page, SECOND)).toBeVisible()
  await button(page, 'Talvez').click()
  await expect(heading(page, THIRD)).toBeVisible()
  await button(page, 'Curtir').click()

  await expect(match(page)).toBeVisible()
  await expect(button(page, 'Entender meus votos')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(heading(page, SECRET)).toBeFocused()
  expect(sent).toEqual([])
  await page.getByRole('link', { name: 'Criar minha órbita' }).click()
  await expect(page).toHaveURL('/orbitas/nova')
  expect(errors).toEqual([])
})

test('sem match, ninguém é avisado, e ainda dá para ver a comemoração', async ({ page }) => {
  await register(page)
  await page.goto('/treino')
  for (const title of [FIRST, SECOND, THIRD]) {
    await expect(heading(page, title)).toBeVisible()
    await button(page, 'Talvez').click()
  }
  await expect(heading(page, 'Sem match, sem climão')).toBeFocused()
  await expect(match(page)).toBeHidden()
  await button(page, 'Ver como é um match').click()
  await match(page).getByRole('button').click()
  await expect(heading(page, SECRET)).toBeFocused()
})

test('treino inteiro pelo teclado, com movimento reduzido', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await register(page)
  await page.goto('/treino')
  await expect(heading(page, FIRST)).toBeVisible()
  // O título vem pronto do servidor. Tecla, ao contrário de toque, não é guardada até a tela ligar.
  await expect
    .poll(() =>
      button(page, 'Curtir').evaluate((el) =>
        Object.keys(el).some((key) => key.startsWith('__reactProps$')),
      ),
    )
    .toBe(true)
  await page.evaluate(() => scrollTo(0, 0))
  await page.keyboard.press('ArrowLeft')
  await expect(heading(page, SECOND)).toBeVisible()
  await page.keyboard.press('ArrowUp')
  await expect(heading(page, THIRD)).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await expect(match(page)).toBeVisible()
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
  await page.keyboard.press('Enter')
  await expect(heading(page, SECRET)).toBeFocused()
})

test('arrastar vota, e soltar perto do centro devolve o card', async ({ page }) => {
  await register(page)
  await page.goto('/treino')
  await expect(heading(page, FIRST)).toBeVisible()
  await drag(page, 40, 0)
  await page.waitForTimeout(500)
  await expect(heading(page, FIRST)).toBeVisible()
  await drag(page, -150, 10)
  await expect(heading(page, SECOND)).toBeVisible()
  await drag(page, 0, -160)
  await expect(heading(page, THIRD)).toBeVisible()
  await drag(page, 150, 10)
  await expect(match(page)).toBeVisible()
})

test('dá para pular e rever', async ({ page }) => {
  await register(page)
  await page.goto('/treino')
  await page.getByRole('link', { name: 'Pular treino' }).click()
  await expect(page).toHaveURL('/orbitas/nova')
  await page.goto('/voce')
  await page.getByRole('link', { name: /Rever o treino/ }).click()
  await expect(heading(page, FIRST)).toBeVisible()
})

test('perfil: nome e avatar mudam e continuam depois de recarregar', async ({ page }) => {
  await register(page)
  await page.goto('/voce/perfil')
  await page.getByLabel('Nome de exibição').fill('   ')
  await button(page, 'Salvar perfil').click()
  await expect(page.getByText('Escreva um nome com até 40 caracteres.')).toBeVisible()
  await page.getByLabel('Nome de exibição').fill('Téo')
  await page.getByRole('radio', { name: 'Foguete' }).check()
  await button(page, 'Salvar perfil').click()
  await expect(page.getByText('Perfil salvo.')).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Nome de exibição')).toHaveValue('Téo')
  await expect(page.getByRole('radio', { name: 'Foguete' })).toBeChecked()
})

test('preferências valem na hora e chegam ao próximo aparelho', async ({ page, browser }) => {
  const errors = watchErrors(page)
  const html = page.locator('html')
  const email = await register(page)
  await page.goto('/voce/preferencias')
  const saved = () =>
    page.waitForResponse((r) => r.url().endsWith('/api/account/preferences') && r.ok())
  const theme = saved()
  await page.getByRole('radio', { name: 'Night' }).check()
  await expect(html).toHaveAttribute('data-theme', 'night')
  await theme
  const motion = saved()
  await page.getByRole('switch', { name: 'Reduzir movimento' }).check()
  await expect(html).toHaveAttribute('data-motion', 'reduce')
  await motion
  await page.reload()
  await expect(page.getByRole('switch', { name: 'Reduzir movimento' })).toBeChecked()

  const phone = await otherDevice(browser)
  await signIn(phone, email)
  await expect(phone).toHaveURL('/orbitas')
  await expect(phone.locator('html')).toHaveAttribute('data-theme', 'night')
  await expect(phone.locator('html')).toHaveAttribute('data-motion', 'reduce')
  await phone.goto('/treino')
  await button(phone, 'Curtir').click()
  expect(await phone.evaluate(() => document.getAnimations().length)).toBe(0)
  expect(errors).toEqual([])
})

test('no Auto, o tema acompanha o aparelho com a página aberta', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await register(page)
  await page.goto('/voce/perfil')
  const html = page.locator('html')
  await expect(html).toHaveAttribute('data-theme', 'day')
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(html).toHaveAttribute('data-theme', 'night')
  await button(page, 'Salvar perfil').click()
  await expect(page.getByText('Perfil salvo.')).toBeVisible()
  await expect(html).toHaveAttribute('data-theme', 'night')
})

for (const colorScheme of ['light', 'dark'] as const)
  test(`telas do onboarding em ${colorScheme}: acessíveis e sem rolagem lateral`, async ({
    page,
  }, info) => {
    const errors = watchErrors(page)
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
    const look = async (name: string) => {
      await expectAccessible(page)
      if (process.env.SHOTS)
        await page.screenshot({
          path: `${process.env.SHOTS}/${info.project.name}-${colorScheme}-${name}.png`,
          fullPage: true,
        })
    }
    await register(page)
    await page.goto('/treino')
    await look('1-treino')
    await button(page, 'Curtir').click()
    await button(page, 'Curtir').click()
    await expect(heading(page, THIRD)).toBeVisible()
    await look('2-estrela')
    await button(page, 'Não curtir').click()
    await expect(heading(page, 'Sem match, sem climão')).toBeVisible()
    await look('3-sem-match')
    await button(page, 'Ver como é um match').click()
    await look('4-match')
    await match(page).getByRole('button').click()
    await look('5-segredo')
    await page.goto('/voce/perfil')
    await page.getByRole('radio', { name: 'Galáxia' }).check()
    await look('6-perfil')
    await page.goto('/voce/preferencias')
    await look('7-preferencias')
    await page.goto('/voce')
    await look('8-voce')
    expect(errors).toEqual([])
  })
