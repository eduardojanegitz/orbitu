import { expect, test, type Page } from '@playwright/test'
import { startIn } from '../support/choice'
import { expectAccessible, watchErrors } from './checks'
import { button, createOrbit, heading, ip, link, makePair, register } from './journey'

test.beforeEach(({ page }) => page.setExtraHTTPHeaders({ 'x-forwarded-for': ip() }))

/** Links grifados fora de um parágrafo: a regra do ADR 0050 não deixa nenhum. */
const underlined = (page: Page) =>
  page
    .locator('main a')
    .evaluateAll((links) =>
      links
        .filter((a) => !a.closest('p, label') && getComputedStyle(a).textDecorationLine !== 'none')
        .map((a) => a.textContent),
    )

for (const colorScheme of ['light', 'dark'] as const)
  test(`a tela da órbita diz onde a pessoa parou, em ${colorScheme}`, async ({
    page: teo,
    browser,
  }, info) => {
    test.slow()
    await teo.emulateMedia({ colorScheme })
    const errors = watchErrors(teo)
    const { guest: lia, orbit } = await makePair(teo, browser)
    const at = `/orbitas/${orbit}`
    const shot = async (name: string) => {
      if (process.env.SHOTS)
        await teo.screenshot({
          path: `${process.env.SHOTS}/${info.project.name}-${colorScheme}-${name}.png`,
          fullPage: true,
        })
    }

    // Sem universo escolhido, um só caminho.
    await startIn(orbit, null)
    await teo.goto(at)
    await expect(heading(teo, 'O que vamos descobrir?')).toBeVisible()
    await expect(heading(teo, 'Os matches aparecem aqui')).toBeVisible()
    await expectAccessible(teo)
    await shot('orbita-nova')
    await link(teo, 'Escolher um universo').click()
    await teo.getByRole('button', { name: /^Série de teste/ }).click()
    await expect(teo).toHaveURL(/\/descobrir$/)

    // Dois matches, e um plano marcado.
    const { cards } = await (await teo.request.get(`/api/orbits/${orbit}/deck?season=2`)).json()
    const post = async (who: Page, action: string, data: object) => {
      const headers = { origin: new URL(teo.url()).origin }
      const sent = await who.request.post(`/api/orbits/${orbit}/${action}`, { headers, data })
      expect(sent.status(), action).toBe(200)
    }
    for (const { id } of cards)
      for (const who of [teo, lia]) await post(who, 'votes', { itemId: id, value: 'LIKE' })
    await post(teo, 'plan', {
      itemId: cards[0].id,
      date: `${new Date().getFullYear() + 1}-05-10`,
      time: '20:00',
      timeZone: 'America/Sao_Paulo',
      revision: null,
    })

    await teo.goto(at)
    await expect(heading(teo, 'Série de teste')).toBeVisible()
    await expect(teo.getByText('Você votou em 2 de 7. Só você vê isto.')).toBeVisible()
    await expect(link(teo, 'Continuar votando')).toBeVisible()
    await expect(link(teo, /^2 matches.*2 em Série de teste/)).toBeVisible()
    await expectAccessible(teo)
    await shot('orbita')
    await link(teo, /^Próximo plano/).click()
    await expect(heading(teo, cards[0].title)).toBeVisible()

    // Encerrar, bloquear e denunciar ficam a um toque.
    await teo.goto(at)
    await link(teo, /^Ajustes da órbita/).click()
    await expect(heading(teo, 'Ajustes da órbita')).toBeVisible()
    await expect(button(teo, 'Encerrar órbita')).toBeVisible()
    await expect(button(teo, 'Bloquear Lia')).toBeVisible()
    await expect(link(teo, 'Denunciar Lia')).toBeVisible()
    await expectAccessible(teo)
    await shot('ajustes')

    for (const [name, path] of [
      ['a-orbita', at],
      ['a-ajustes', `${at}/ajustes`],
      ['a-descobrir', `${at}/descobrir`],
      ['a-explorar', `${at}/explorar`],
      ['a-nossos', `${at}/nossos`],
      ['a-plano', `${at}/nossos/${cards[0].id}`],
      ['a-votos', `${at}/votos`],
      ['a-chat', `${at}/chat`],
      ['a-orbitas', '/orbitas'],
      ['a-voce', '/voce'],
      ['a-seguranca', '/voce/seguranca'],
      ['a-creditos', '/creditos'],
    ] as const) {
      await teo.goto(path)
      await expect(teo.getByRole('heading', { level: 1 }).first()).toBeAttached()
      expect(await underlined(teo), path).toEqual([])
      await shot(name)
    }
    expect(errors).toEqual([])
  })

test('antes do aceite, Ajustes leva de volta ao convite', async ({ page }) => {
  await register(page)
  await createOrbit(page)
  const at = new URL(page.url()).pathname
  await page.goto(`${at}/ajustes`)
  await expect(page).toHaveURL(at)
})
