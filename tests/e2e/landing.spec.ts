import { expect, test } from '@playwright/test'
import { expectAccessible, watchErrors } from './checks'
import { button, heading, ip, register } from './journey'

test.use({ extraHTTPHeaders: { 'x-forwarded-for': ip() } })

test('dá para votar na demonstração sem enviar nada, e começar a conta', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/')
  const sent: string[] = []
  page.on('request', (request) => request.method() !== 'GET' && sent.push(request.url()))
  await button(page, 'Curtir').click()
  await expect(page.getByText(/Se a outra pessoa também curtir, dá match/)).toBeVisible()
  await button(page, 'Talvez').click()
  await expect(page.getByText(/Só você vê/)).toBeVisible()
  await button(page, 'Não curtir').click()
  await expect(button(page, 'Votar de novo')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(heading(page, 'O do elevador entre dois andares')).toBeVisible()
  expect(sent).toEqual([])
  await page.getByRole('link', { name: 'Criar minha órbita' }).first().click()
  await expect(page).toHaveURL('/cadastro')
  expect(errors).toEqual([])
})

test('as setas só votam com o foco na demonstração', async ({ page }) => {
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  await page.keyboard.press('ArrowRight')
  await expect(page.getByText(/Arraste para os lados/)).toBeVisible()
  await button(page, 'Talvez').focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByText(/Se a outra pessoa também curtir/)).toBeVisible()
})

test('no toque, deslizar na vertical rola a página e arrastar para o lado vota', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'mobile', 'Só há toque no celular')
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  const client = await page.context().newCDPSession(page)
  const swipe = async (dx: number, dy: number) => {
    const card = page.locator('[data-position="0"]')
    await card.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await page.waitForTimeout(400)
    const box = (await card.boundingBox())!
    const before = await page.evaluate(() => scrollY)
    const [x, y] = [box.x + 100, box.y + 250]
    const touch = (type: 'touchStart' | 'touchMove', part: number) =>
      client.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: [{ x: x + dx * part, y: y + dy * part }],
      })
    await touch('touchStart', 0)
    for (let i = 1; i <= 10; i++) await touch('touchMove', i / 10)
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await page.waitForTimeout(400)
    return (await page.evaluate(() => scrollY)) - before
  }
  expect(await swipe(0, -200)).toBeGreaterThan(100)
  await expect(page.getByText(/Arraste para os lados/)).toBeVisible()
  expect(await swipe(150, 0)).toBe(0)
  await expect(page.getByText(/Se a outra pessoa também curtir/)).toBeVisible()
})

test('os mundos se encontram com a rolagem; com movimento reduzido, já estão juntos', async ({
  page,
}) => {
  const lens = page.locator('.meeting-lens')
  const opacity = () => lens.evaluate((el) => Number(getComputedStyle(el).opacity))
  await page.goto('/')
  await expect.poll(opacity).toBe(0)
  const party = page.locator('.meeting').getByRole('img', { name: 'Planeta Giro, toca aqui' })
  await expect(party).toHaveCount(0)
  await page.locator('.meeting').evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await expect.poll(opacity).toBeGreaterThan(0.2)
  await page.evaluate(() => scrollBy(0, 120))
  await expect(party).toHaveCount(1)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  await page.evaluate(() => scrollTo(0, 0))
  expect(await opacity()).toBe(1)
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
})

test('quem já entrou é levado às órbitas, não ao cadastro', async ({ page }) => {
  await register(page)
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Criar minha órbita' })).toHaveCount(0)
  await page.getByRole('link', { name: 'Ver minhas órbitas' }).first().click()
  await expect(page).toHaveURL('/orbitas')
})

test('ícones e imagem de compartilhamento existem, e a página segue fora dos buscadores', async ({
  page,
  request,
}) => {
  await page.goto('/')
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/)
  const links = [
    ...(await page
      .locator('link[rel*=icon]')
      .evaluateAll((all) => all.map((l) => l.getAttribute('href')!))),
    new URL((await page.locator('meta[property="og:image"]').getAttribute('content'))!).pathname,
    '/favicon.ico',
  ]
  expect(links.length).toBe(5)
  for (const link of links) {
    const response = await request.get(link)
    expect([link, response.status()]).toEqual([link, 200])
    expect(response.headers()['content-type']).toMatch(/^image\//)
  }
})

for (const colorScheme of ['light', 'dark'] as const)
  test(`landing em ${colorScheme}, seção por seção`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme })
    await page.goto('/')
    const shots = await page.evaluate(() =>
      Math.ceil(document.documentElement.scrollHeight / innerHeight),
    )
    for (let i = 0; i < shots; i++) {
      await page.evaluate((n) => scrollTo(0, n * innerHeight), i)
      await page.waitForTimeout(process.env.SHOTS ? 900 : 50)
      if (process.env.SHOTS)
        await page.screenshot({
          path: `${process.env.SHOTS}/${info.project.name}-${colorScheme}-land-${String(i).padStart(2, '0')}.png`,
        })
    }
    await expectAccessible(page)
  })

test('os créditos atribuem os dados ao TMDB, sem sugerir vínculo', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Créditos' }).click()
  await expect(page.getByRole('heading', { name: 'Créditos', level: 1 })).toBeVisible()
  await expect(
    page.getByText(
      'This product uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB.',
    ),
  ).toBeVisible()
  const logo = page.getByRole('img', { name: 'TMDB' })
  await expect(logo).toBeVisible()
  expect(await logo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
  await expect(page.getByText(/não tem vínculo/)).toBeVisible()
  await expectAccessible(page)
})
