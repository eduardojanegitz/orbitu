import { randomInt } from 'node:crypto'
import { expect, test, type Browser, type Page } from '@playwright/test'
import { linkIn, waitForMail } from '../support/mail'
import { totp } from '../support/totp'
import { expectAccessible, watchErrors } from './checks'

const PASSWORD = 'uma senha bem comprida'
const NEW_PASSWORD = 'outra senha bem comprida'
const newEmail = () => `pessoa-${crypto.randomUUID()}@example.com`
const ip = () => `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`

// Um IP por teste, para os limites de um não atrapalharem outro.
test.beforeEach(({ page }) => page.setExtraHTTPHeaders({ 'x-forwarded-for': ip() }))

const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: true })
const heading = (page: Page, name: string) => page.getByRole('heading', { name })
const password = (page: Page, label = 'Senha') =>
  page.getByRole('textbox', { name: label, exact: true })

async function signUp(page: Page, email: string) {
  await page.goto('/cadastro')
  await page.getByLabel('Nome de exibição').fill('Lia')
  await page.getByLabel('E-mail').fill(email)
  await password(page).fill(PASSWORD)
  await page.getByLabel('Tenho 18 anos ou mais').check()
  await page.getByLabel(/Li e aceito/).check()
  await button(page, 'Criar conta').click()
  await expect(heading(page, 'Confira seu e-mail')).toBeFocused()
}

async function register(page: Page, email = newEmail()) {
  await signUp(page, email)
  await page.goto(linkIn(await waitForMail(email, /Confirme/)))
  await password(page).fill(PASSWORD)
  await button(page, 'Confirmar e entrar').click()
  await expect(page).toHaveURL('/voce')
  return email
}

async function signIn(page: Page, email: string, secret = PASSWORD) {
  await page.goto('/entrar')
  await page.getByLabel('E-mail').fill(email)
  await password(page).fill(secret)
  await button(page, 'Entrar').click()
}

async function otherDevice(browser: Browser) {
  const context = await browser.newContext({ extraHTTPHeaders: { 'x-forwarded-for': ip() } })
  return context.newPage()
}

test('cadastro, confirmação, saída e volta', async ({ page }) => {
  const errors = watchErrors(page)
  const email = await register(page)
  await expect(page.getByText(email)).toBeVisible()
  await page.goto('/entrar')
  await expect(page).toHaveURL('/voce')
  await button(page, 'Sair da conta').click()
  await expect(page).toHaveURL('/')
  await page.goto('/voce/seguranca')
  await expect(page).toHaveURL('/entrar')
  await signIn(page, email)
  await expect(page).toHaveURL('/voce')
  expect(errors).toEqual([])
})

test('erros do cadastro aparecem nos campos e o foco vai ao primeiro', async ({ page }) => {
  await page.goto('/cadastro')
  await button(page, 'Criar conta').click()
  await expect(page.getByLabel('Nome de exibição')).toBeFocused()
  await expect(page.getByText('Aceite os termos para continuar.')).toBeVisible()
  await expectAccessible(page)
  await page.getByLabel('Nome de exibição').fill('Lia')
  await expect(page.getByText(/Escreva um nome/)).toBeHidden()
})

test('senha errada, conta inexistente e queda de conexão têm mensagem clara', async ({ page }) => {
  await signIn(page, newEmail())
  const alert = page.locator('form').getByRole('alert')
  await expect(alert).toContainText('E-mail ou senha incorretos.')
  await page.route('**/api/**', (route) => route.abort())
  await button(page, 'Entrar').click()
  await expect(alert).toContainText('Confira sua conexão')
})

test('entrar sem confirmar o e-mail leva ao reenvio', async ({ page }) => {
  const email = newEmail()
  await signUp(page, email)
  await signIn(page, email)
  await expect(heading(page, 'Falta confirmar seu e-mail')).toBeFocused()
  await button(page, 'Enviar de novo').click()
  await expect(page.getByText(/Pedido feito/)).toBeVisible()
})

test('recuperação troca a senha, e o link não serve de novo', async ({ page }) => {
  const email = await register(page)
  await page.context().clearCookies()
  await page.goto('/recuperar-senha')
  await page.getByLabel('E-mail').fill(email)
  await button(page, 'Enviar link').click()
  await expect(heading(page, 'Confira seu e-mail')).toBeFocused()
  const link = linkIn(await waitForMail(email, /Crie uma senha/))
  await page.goto(link)
  await password(page, 'Nova senha').fill(NEW_PASSWORD)
  await button(page, 'Salvar senha').click()
  await expect(heading(page, 'Senha salva')).toBeFocused()
  await page.goto('/')
  await page.goto(link)
  await password(page, 'Nova senha').fill(PASSWORD)
  await button(page, 'Salvar senha').click()
  await expect(page.getByText(/expirou ou já foi usado/)).toBeVisible()
  await signIn(page, email, NEW_PASSWORD)
  await expect(page).toHaveURL('/voce')
})

test('duas etapas: ativar, entrar com código e com código reserva', async ({ page, browser }) => {
  const errors = watchErrors(page)
  const email = await register(page)
  await page.goto('/voce/seguranca')
  await button(page, 'Ativar duas etapas').click()
  await password(page, 'Senha atual').fill(PASSWORD)
  await button(page, 'Continuar').click()
  const uri = await page.getByRole('link', { name: /Abrir no aplicativo/ }).getAttribute('href')
  await expect(page.getByRole('img', { name: /Código QR/ })).toBeVisible()
  await expectAccessible(page)
  await page.getByLabel('Código de 6 dígitos').fill(totp(uri!))
  await button(page, 'Confirmar código').click()
  await expect(heading(page, 'Guarde seus códigos reserva')).toBeVisible()
  const backup = await page.getByRole('main').getByRole('listitem').first().textContent()
  await button(page, 'Já guardei').click()
  await expect(page.getByText(/Ativada/)).toBeVisible()
  expect(errors).toEqual([])

  const phone = await otherDevice(browser)
  await signIn(phone, email)
  await expect(heading(phone, 'Verificação em duas etapas')).toBeFocused()
  await phone.getByLabel('Código de 6 dígitos').fill('12')
  await button(phone, 'Entrar').click()
  await expect(phone.getByText(/Digite os 6 números/)).toBeVisible()
  await phone.getByLabel('Código de 6 dígitos').fill(totp(uri!))
  await button(phone, 'Entrar').click()
  await expect(phone).toHaveURL('/voce')

  const tablet = await otherDevice(browser)
  await signIn(tablet, email)
  await button(tablet, 'Usar código reserva').click()
  await tablet.getByLabel('Código reserva').fill(backup!.toLowerCase())
  await button(tablet, 'Entrar').click()
  await expect(tablet).toHaveURL('/voce')
})

test('trocar a senha e encerrar sessões derrubam os outros aparelhos', async ({
  page,
  browser,
}) => {
  const email = await register(page)
  const phone = await otherDevice(browser)
  await signIn(phone, email)
  await expect(phone).toHaveURL('/voce')
  await page.goto('/voce/seguranca')
  await button(page, /^Encerrar .+ em .+/).click()
  await expect(page.getByText('Sessão encerrada.')).toBeVisible()
  await phone.reload()
  await expect(phone).toHaveURL('/entrar')

  await signIn(phone, email)
  await expect(phone).toHaveURL('/voce')
  await button(page, 'Alterar senha').click()
  await password(page, 'Senha atual').fill(PASSWORD)
  await password(page, 'Nova senha').fill(NEW_PASSWORD)
  await button(page, 'Salvar senha').click()
  await expect(page.getByText(/Senha alterada/)).toBeVisible()
  await phone.reload()
  await expect(phone).toHaveURL('/entrar')
  await page.reload()
  await expect(heading(page, 'Segurança')).toBeVisible()
})

for (const colorScheme of ['light', 'dark'] as const)
  test(`telas de conta acessíveis em ${colorScheme}`, async ({ page }, info) => {
    const errors = watchErrors(page)
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
    const look = async (name: string) => {
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await expectAccessible(page)
      if (process.env.SHOTS)
        await page.screenshot({
          path: `${process.env.SHOTS}/${info.project.name}-${colorScheme}-${name}.png`,
          fullPage: true,
        })
    }
    const paths = ['cadastro', 'entrar', 'recuperar-senha', 'redefinir-senha', 'confirmar-email']
    for (const path of [...paths, 'privacidade', 'dev/emails']) {
      await page.goto(`/${path}`)
      await look(path.replace('/', '-'))
    }
    const email = newEmail()
    await signUp(page, email)
    await look('enviado')
    await page.goto(linkIn(await waitForMail(email, /Confirme/)))
    await password(page).fill(PASSWORD)
    await button(page, 'Confirmar e entrar').click()
    await expect(page).toHaveURL('/voce')
    await look('voce')
    await page.goto('/voce/seguranca')
    await look('seguranca')
    await button(page, 'Ativar duas etapas').click()
    await password(page, 'Senha atual').fill(PASSWORD)
    await button(page, 'Continuar').click()
    const uri = await page.getByRole('link', { name: /Abrir no aplicativo/ }).getAttribute('href')
    await look('qr')
    await page.getByLabel('Código de 6 dígitos').fill(totp(uri!))
    await button(page, 'Confirmar código').click()
    await expect(heading(page, 'Guarde seus códigos reserva')).toBeVisible()
    await look('codigos')
    expect(errors).toEqual([])
  })
