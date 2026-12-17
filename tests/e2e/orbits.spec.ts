import { expect, test, type Page } from '@playwright/test'
import { expectAccessible, watchErrors } from './checks'
import { button, heading, ip, otherDevice, register } from './journey'

test.beforeEach(({ page }) => page.setExtraHTTPHeaders({ 'x-forwarded-for': ip() }))

const link = (page: Page, name: string | RegExp) => page.getByRole('link', { name, exact: true })

async function createOrbit(page: Page, nickname = 'Meu bem') {
  await page.goto('/orbitas/nova')
  await page.getByLabel('Amizade').check()
  await page.getByLabel('Como você chama essa pessoa?').fill(nickname)
  await button(page, 'Criar e convidar').click()
  await expect(heading(page, `Convide ${nickname}`)).toBeVisible()
}

/** O mesmo link que o botão "Copiar link" entrega. */
async function inviteLink(page: Page) {
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async (text: string) => void (document.title = text) },
    }),
  )
  await button(page, 'Copiar link').click()
  await expect(page.getByText('Link copiado.')).toBeVisible()
  return page.title()
}

const inviteCode = (page: Page) => page.getByText(/^ORB-.{4}-.{4}$/).innerText()

test('convite leva uma pessoa nova do link ao aceite', async ({ page, browser }) => {
  const errors = watchErrors(page)
  await register(page, { name: 'Téo' })
  await expect(heading(page, 'Nenhuma órbita ainda')).toBeVisible()
  await createOrbit(page)
  const url = await inviteLink(page)

  const guest = await otherDevice(browser)
  const guestErrors = watchErrors(guest)
  const requested: string[] = []
  guest.on('request', (request) => requested.push(request.url()))
  await guest.goto(url)
  await expect(heading(guest, 'Téo chamou você para uma órbita')).toBeVisible()
  await expect(guest.getByText('Meu bem')).toHaveCount(0)
  // O token fica depois de "#": nenhuma requisição o leva no endereço.
  const token = url.split('token=')[1]!
  expect(requested.filter((address) => address.includes(token) && !address.includes('#'))).toEqual(
    [],
  )
  expect(guest.url()).not.toContain(token)
  await expect(link(guest, 'Criar conta e continuar')).toBeVisible()

  // Criar a conta volta ao convite, sem aceitá-lo.
  await register(guest, { name: 'Lia', destination: '/convite/aceitar' })
  await expect(heading(guest, 'Entrar em órbita com Téo?')).toBeVisible()
  await page.reload()
  await expect(heading(page, 'Convide Meu bem')).toBeVisible()

  await button(guest, 'Aceitar convite').click()
  await expect(heading(guest, 'Você e Téo')).toBeVisible()
  await expect(guest.getByText(/Vocês estão em órbita/)).toBeVisible()
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await expect(heading(page, 'Você e Lia')).toBeVisible()

  // Encerrar tira o acesso dos dois.
  const address = guest.url()
  await button(page, 'Encerrar órbita').click()
  await expect(button(page, 'Manter órbita')).toBeFocused()
  await page.getByRole('dialog').getByRole('button', { name: 'Encerrar órbita' }).click()
  await expect(page).toHaveURL('/orbitas')
  await expect(page.getByText('Órbita encerrada.')).toBeVisible()
  expect(errors).toEqual([])
  expect(guestErrors).toEqual([])
  expect((await guest.goto(address))!.status()).toBe(404)
  await guest.goto('/orbitas')
  await expect(heading(guest, 'Nenhuma órbita ainda')).toBeVisible()
})

test('código, cancelamento e convite novo', async ({ page, browser }) => {
  await register(page, { name: 'Téo' })
  await createOrbit(page)
  const old = await inviteCode(page)
  await button(page, 'Cancelar este convite').click()
  await button(page, 'Cancelar convite').click()
  await expect(heading(page, 'Não há convite aberto')).toBeVisible()

  const guest = await otherDevice(browser)
  await register(guest)
  await link(guest, 'Tenho um código').click()
  const typeCode = async (code: string) => {
    await guest.getByLabel('Código').fill(code)
    await button(guest, 'Ver convite').click()
  }
  await typeCode('123')
  await expect(guest.getByText(/8 letras e números/)).toBeVisible()
  await typeCode(old)
  await expect(guest.getByText(/não está disponível/)).toBeVisible()

  await button(page, 'Criar novo convite').click()
  await expect(heading(page, 'Convide Meu bem')).toBeVisible()
  await typeCode((await inviteCode(page)).toLowerCase())
  await expect(heading(guest, 'Entrar em órbita com Téo?')).toBeVisible()
})

test('recusar, denunciar e bloquear quem enviou', async ({ page, browser }) => {
  await register(page, { name: 'Téo' })
  await createOrbit(page)
  const url = await inviteLink(page)
  const guest = await otherDevice(browser)
  await register(guest)
  await guest.goto(url)
  await button(guest, 'Recusar').click()
  await expect(heading(guest, 'Convite recusado')).toBeVisible()
  await link(guest, 'Denunciar Téo').click()
  await button(guest, 'Enviar denúncia').click()
  await expect(guest.getByText('Escolha um motivo.')).toBeVisible()
  await guest.getByLabel('Outro motivo').check()
  await guest.getByLabel(/Quer contar mais/).fill('Não conheço.')
  await button(guest, 'Enviar denúncia').click()
  await expect(heading(guest, 'Denúncia registrada')).toBeFocused()
  await button(guest, 'Bloquear Téo').click()
  await button(guest, 'Bloquear').click()
  await expect(guest.getByText('Bloqueio ativado.')).toBeVisible()

  // Quem convidou só vê que o convite acabou. O próximo não abre para quem bloqueou.
  await page.reload()
  await expect(heading(page, 'Não há convite aberto')).toBeVisible()
  await button(page, 'Criar novo convite').click()
  await expect(heading(page, 'Convide Meu bem')).toBeVisible()
  await guest.goto(await inviteLink(page))
  await expect(heading(guest, 'Este convite não está disponível')).toBeVisible()
})

for (const colorScheme of ['light', 'dark'] as const)
  test(`telas de órbita acessíveis em ${colorScheme}`, async ({ page, browser }, info) => {
    const guest = await otherDevice(browser)
    const errors = [watchErrors(page), watchErrors(guest)]
    for (const each of [page, guest]) {
      await each.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
      await each.setViewportSize(page.viewportSize()!)
    }
    const look = async (target: Page, name: string) => {
      await expect(target.getByRole('heading', { level: 1 })).toBeVisible()
      await expectAccessible(target)
      if (process.env.SHOTS)
        await target.screenshot({
          path: `${process.env.SHOTS}/${info.project.name}-${colorScheme}-${name}.png`,
          fullPage: true,
        })
    }
    // Nome longo e sem espaços: o pior caso para a largura.
    await register(page, { name: 'Maximilianoferdinandoalbuquerquedasilvaa' })
    await page.goto('/orbitas/nova')
    await button(page, 'Criar e convidar').click()
    await expect(page.getByText('Escolha um tipo.')).toBeVisible()
    await look(page, 'orbita-nova')
    await createOrbit(page, 'Lia')
    await look(page, 'orbita-convite')
    const url = await inviteLink(page)
    await button(page, 'Cancelar este convite').click()
    await look(page, 'orbita-cancelar')
    await button(page, 'Manter convite').click()

    await guest.goto('/convite')
    await look(guest, 'convite-indisponivel')
    await guest.goto(url)
    await look(guest, 'convite-recebido')
    await register(guest, { destination: '/convite/aceitar' })
    await look(guest, 'convite-aceitar')
    await button(guest, 'Aceitar convite').click()
    await expect(link(guest, /^Denunciar/)).toBeVisible()
    await look(guest, 'orbita-ativa')
    await guest.goto('/orbitas')
    await look(guest, 'orbitas')
    await page.goto('/orbitas/codigo')
    await look(page, 'orbita-codigo')
    await page.goto('/orbitas')
    await page.getByRole('link', { name: /Você e Lia/ }).click()
    await link(page, 'Denunciar Lia').click()
    await look(page, 'denunciar')
    expect(errors.flat()).toEqual([])
  })
