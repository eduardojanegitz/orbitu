import { expect, test } from '@playwright/test'
import { fileReport, grantRole } from '../support/staff'
import { totp } from '../support/totp'
import { expectAccessible, watchErrors } from './checks'
import { enterPanel, turnOnTwoFactor } from './panel'
import { button, heading, ip, link, makePair, otherDevice, register, signIn } from './journey'

test.beforeEach(({ page }) => page.setExtraHTTPHeaders({ 'x-forwarded-for': ip() }))

const SCREENS = ['/admin', '/admin/papeis', '/admin/registro', '/admin/metricas', '/admin/saude']

test('sem papel ou sem segundo fator, o painel não existe', async ({ page }) => {
  const email = await register(page)
  for (const path of SCREENS) expect((await page.request.get(path)).status(), path).toBe(404)
  await grantRole(email, 'ADMINISTRATION')
  for (const path of SCREENS) expect((await page.request.get(path)).status(), path).toBe(404)
})

test('da porta ao registro: código, papéis e o que ficou anotado', async ({ page, browser }) => {
  test.slow()
  const errors = watchErrors(page)
  const other = await otherDevice(browser)
  const teoEmail = await register(other, { name: 'Téo' })
  await other.context().close()
  const email = await register(page)
  const uri = await turnOnTwoFactor(page)
  await grantRole(email, 'ADMINISTRATION')

  // Com papel e segundo fator, todas as telas mostram só a porta.
  for (const path of SCREENS) {
    await page.goto(path)
    await expect(heading(page, 'Confirme que é você')).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Seções do painel' })).not.toContainText(
      'Papéis',
    )
  }
  await expectAccessible(page)
  await page.goto('/admin')
  await page.getByLabel('Código de 6 dígitos').fill('000000')
  await button(page, 'Entrar no painel').click()
  await expect(page.getByRole('main').getByRole('alert')).toContainText('código')
  await page.getByLabel('Código de 6 dígitos').fill(totp(uri))
  await button(page, 'Entrar no painel').click()
  await expect(heading(page, 'Painel')).toBeVisible()
  await expect(page.getByText('Seus papéis: Administração.')).toBeVisible()
  await expectAccessible(page)

  await link(page, /^Papéis/)
    .first()
    .click()
  await expect(heading(page, 'Papéis')).toBeVisible()
  await expectAccessible(page)
  // Só pelo teclado.
  await page.getByLabel('E-mail da conta').fill(teoEmail)
  await page.getByLabel('Papel', { exact: true }).selectOption({ label: 'Moderação' })
  await page.getByLabel('Dar o papel').check()
  await page.getByLabel('Motivo').fill('atender as denúncias do teste')
  await page.getByLabel('Motivo').press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.getByText('Mudança registrada.')).toBeVisible()
  await expect(
    page.getByRole('main').getByRole('listitem').filter({ hasText: teoEmail }),
  ).toContainText('Segundo fator desligado')
  // O próprio papel não muda.
  await page.getByLabel('E-mail da conta').fill(email)
  await page.getByLabel('Tirar o papel').check()
  await page.getByLabel('Motivo').fill('tentando tirar o meu')
  await button(page, 'Registrar mudança').click()
  await expect(page.getByRole('main').getByRole('alert')).toContainText(
    'Ninguém muda os próprios papéis',
  )

  await page
    .getByRole('navigation', { name: 'Seções do painel' })
    .getByRole('link', { name: 'Registro' })
    .click()
  await expect(heading(page, 'Registro')).toBeVisible()
  // O registro é de todos: os outros testes também escrevem nele.
  const entries = page.getByRole('main').getByRole('listitem').filter({ hasText: email })
  await expect(entries.nth(0)).toContainText('Papel retirado')
  await expect(entries.nth(0)).toContainText('Recusado')
  await expect(entries.nth(1)).toContainText('Papel dado')
  await expect(entries.nth(1)).toContainText('Motivo: atender as denúncias do teste')
  await expect(entries.nth(2)).toContainText('Entrada no painel')
  await expect(entries.nth(3)).toContainText('código errado')
  await expectAccessible(page)
  // Só as duas recusas feitas de propósito: o código errado e o próprio papel.
  expect(errors).toEqual([
    'Failed to load resource: the server responded with a status of 400 (Bad Request)',
    'Failed to load resource: the server responded with a status of 422 (Unprocessable Entity)',
  ])
})

test('moderação: fila, trechos com motivo, fim da órbita e suspensão', async ({
  page,
  browser,
}) => {
  test.slow()
  const { orbit } = await makePair(page, browser)
  const { report, teoEmail } = await fileReport(orbit)
  const mod = await otherDevice(browser)
  const errors = watchErrors(mod)
  const email = await register(mod, { name: 'Moderação' })
  const uri = await turnOnTwoFactor(mod)
  await grantRole(email, 'MODERATION')
  await mod.goto('/admin')
  await mod.getByLabel('Código de 6 dígitos').fill(totp(uri))
  await button(mod, 'Entrar no painel').click()
  await expect(heading(mod, 'Painel')).toBeVisible()
  await expect(mod.getByRole('navigation', { name: 'Seções do painel' })).not.toContainText(
    'Papéis',
  )

  await mod
    .getByRole('navigation', { name: 'Seções do painel' })
    .getByRole('link', { name: 'Denúncias' })
    .click()
  await expect(heading(mod, 'Denúncias')).toBeVisible()
  await expectAccessible(mod)
  await mod.locator(`a[href="/admin/denuncias/${report}"]`).click()
  await expect(heading(mod, 'Assédio ou ameaça')).toBeVisible()
  await expect(mod.getByText('Ele me ameaçou na conversa.')).toBeVisible()
  // O trecho não vem com a página.
  await expect(mod.getByText('trecho ofensivo copiado')).toHaveCount(0)
  expect(await mod.content()).not.toContain('trecho ofensivo copiado')
  await expectAccessible(mod)

  const excerpts = mod.getByRole('region', { name: 'Trechos da conversa' })
  await excerpts.getByLabel('Motivo').fill('conferir a ameaça relatada')
  await excerpts.getByRole('button', { name: 'Ler os trechos' }).click()
  await expect(excerpts.getByText('trecho ofensivo copiado')).toBeVisible()

  const end = mod.getByRole('region', { name: 'Encerrar a órbita' })
  await end.getByLabel('Motivo').fill('ameaça confirmada nos trechos')
  await end.getByRole('button', { name: 'Encerrar a órbita' }).click()
  await expect(mod.getByText('Órbita encerrada.').first()).toBeVisible()
  await expect(mod.getByRole('region', { name: 'Encerrar a órbita' })).toHaveCount(0)

  await mod.getByRole('link', { name: 'Ver conta' }).first().click()
  await expect(mod.getByText(teoEmail)).toBeVisible()
  await expectAccessible(mod)
  const suspend = mod.getByRole('region', { name: 'Suspender' })
  await suspend.getByLabel('Motivo').fill('ameaça confirmada nos trechos')
  await suspend.getByRole('button', { name: 'Suspender conta' }).click()
  await expect(mod.getByText(/^Suspensa desde/)).toBeVisible()

  await mod.goto(`/admin/denuncias/${report}`)
  const resolve = mod.getByRole('region', { name: 'Resolver' })
  await resolve.getByLabel('Decisão').selectOption({ label: 'Conta suspensa' })
  await resolve.getByLabel('Motivo').fill('órbita encerrada e conta suspensa')
  await resolve.getByRole('button', { name: 'Resolver denúncia' }).click()
  await expect(mod.getByText(/^Resolvida em .*: Conta suspensa\.$/)).toBeVisible()
  expect(errors).toEqual([])

  // Téo perdeu a sessão e não entra de novo.
  await page.goto('/orbitas')
  await expect(page).toHaveURL(/\/entrar/)
  await signIn(page, teoEmail)
  await expect(page.getByText(/Esta conta está suspensa\./)).toBeVisible()
})

test('catálogo: universos, histórico e categorias, só para o Editor', async ({ page }) => {
  test.slow()
  const errors = watchErrors(page)
  const email = await register(page)
  const uri = await turnOnTwoFactor(page)
  await grantRole(email, 'MODERATION')
  await enterPanel(page, uri)
  // Dentro do painel, a tela sem permissão é a de página inexistente.
  await page.goto('/admin/catalogo')
  await expect(heading(page, 'Esta página saiu de órbita')).toBeVisible()
  await page.goto('/admin')
  await expect(page.getByRole('link', { name: 'Catálogo' })).toHaveCount(0)

  await grantRole(email, 'EDITOR')
  await page.goto('/admin')
  await link(page, 'Catálogo').first().click()
  await expect(heading(page, 'Catálogo')).toBeVisible()
  await expectAccessible(page)

  // O universo de teste está publicado, com categoria, e mostra a última sincronização.
  await page.getByRole('link', { name: /Série de teste/ }).click()
  await expect(heading(page, 'Série de teste')).toBeVisible()
  await expect(button(page, 'Ocultar')).toBeVisible()
  await expect(page.getByLabel('Categoria')).toHaveValue(/.+/)
  await link(page, 'Catálogo').first().click()

  // Sem o token do TMDB neste ambiente, a busca diz o motivo em vez de falhar calada.
  await page.getByLabel('Série', { exact: true }).check()
  await page.getByLabel('Nome', { exact: true }).fill('qualquer')
  await button(page, 'Buscar no TMDB').click()
  await expect(page.getByText('O token do TMDB não está configurado neste ambiente.')).toBeVisible()

  const name = `Clássicos ${crypto.randomUUID().slice(0, 6)}`
  await page.getByLabel('Nova categoria').fill(name)
  await button(page, 'Criar categoria').click()
  await expect(page.getByText(name, { exact: true })).toBeVisible()
  await button(page, `Subir ${name}`).click()
  await expect(page.getByRole('status').getByText('Ordem atualizada.')).toBeVisible()
  await page.goto('/admin/registro')
  await expect(page.getByText('Categoria criada').first()).toBeVisible()
  await expect(page.getByText('Categoria movida').first()).toBeVisible()
  // O 404 é a tela sem permissão do começo: desde a 5.6, a recusa responde 404 de verdade.
  expect(errors).toEqual([
    expect.stringMatching(/status of 404/),
    expect.stringMatching(/status of 503/),
  ])
})

test('operação vê métricas e saúde, só em números da plataforma', async ({ page }) => {
  const errors = watchErrors(page)
  const email = await register(page)
  const uri = await turnOnTwoFactor(page)
  await grantRole(email, 'OPERATIONS')
  await enterPanel(page, uri)
  const sections = page.getByRole('navigation', { name: 'Seções do painel' })
  await expect(sections).not.toContainText('Denúncias')

  await sections.getByRole('link', { name: 'Métricas' }).click()
  await expect(heading(page, 'Métricas')).toBeVisible()
  const weekly = page.getByRole('region', { name: 'Contagens das últimas 8 semanas fechadas' })
  await expect(weekly.getByRole('rowheader', { name: 'Contas criadas' })).toBeVisible()
  await expect(weekly.getByRole('columnheader', { name: /^Semana de/ })).toHaveCount(8)
  await expect(page.getByRole('heading', { name: 'Conquistas' })).toBeVisible()
  await expect(page.getByText('Volta completa')).toBeVisible()
  await expect(page.getByText(email)).toHaveCount(0)
  await expectAccessible(page)

  await sections.getByRole('link', { name: 'Saúde' }).click()
  await expect(heading(page, 'Saúde')).toBeVisible()
  // O servidor dos testes tem um agendador de mentira, e outro teste o derruba; no site, ainda não há.
  const reminders = page.getByRole('listitem').filter({ hasText: 'Lembretes' })
  await expect(reminders).toContainText(/(Funcionando|Atenção)Falhas ao entregar/)
  await expect(page.getByText('Espaço do banco (Neon, 1 GB)')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Cópia de segurança' })).toBeVisible()
  await expectAccessible(page)

  // Um erro de verdade em um script do app chega ao painel sem dizer de quem.
  const report = page.waitForRequest('**/api/screen-errors')
  await page.evaluate(() => {
    const error = new RangeError(`segredo de ${document.title}`)
    error.stack = `RangeError\n at ${location.origin}/_next/static/x.js:1:1`
    dispatchEvent(new ErrorEvent('error', { error }))
    // Extensão do navegador: não é nosso.
    const alien = new SyntaxError('extensão')
    alien.stack = 'SyntaxError\n at chrome-extension://abc/x.js:1:1'
    dispatchEvent(new ErrorEvent('error', { error: alien }))
  })
  const sent = await report
  expect(sent.postDataJSON()).toEqual({
    kind: 'RangeError',
    screen: '/admin/saude',
    version: 'local',
  })
  expect((await sent.allHeaders()).cookie).toBeUndefined()
  expect((await sent.response())!.status()).toBe(200)
  await page.reload()
  const screens = page.getByRole('region', { name: 'Erros de tela' })
  await expect(screens.getByText(/^RangeError: \d+ ve/)).toBeVisible()
  await expectAccessible(page)
  expect(errors).toEqual([])
})
