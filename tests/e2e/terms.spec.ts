import { execFileSync } from 'node:child_process'
import { expect, test, type Page } from '@playwright/test'
import { Client } from 'pg'
import { testEnv } from '../support/test-env'
import { expectAccessible, watchErrors } from './checks'
import { button, heading, ip, link, register } from './journey'

test.beforeEach(({ page }) => page.setExtraHTTPHeaders({ 'x-forwarded-for': ip() }))

const shot = async (page: Page, name: string) => {
  if (process.env.SHOTS)
    await page.screenshot({
      path: `${process.env.SHOTS}/${test.info().project.name}-${name}.png`,
      fullPage: true,
    })
}
const query = async (sql: string, values: string[]) => {
  const db = new Client({ connectionString: testEnv.DATABASE_URL })
  await db.connect()
  await db.query(sql, values).finally(() => db.end())
}
const outdate = (email: string) =>
  query(`UPDATE "user" SET terms_version = 'versao-antiga' WHERE email = $1`, [email])

for (const colorScheme of ['light', 'dark'] as const)
  test(`termos e privacidade: completos e acessíveis em ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme })
    const errors = watchErrors(page)
    await page.goto('/termos')
    await expect(heading(page, 'Termos de uso')).toBeVisible()
    await expect(page.getByText(/^Versão de \d\d\/\d\d\/\d{4}$/)).toBeVisible()
    await expect(heading(page, 'Como contestar')).toBeVisible()
    await expect(page.getByText('Versão provisória', { exact: true })).toBeVisible()
    await expectAccessible(page)
    await shot(page, `termos-${colorScheme}`)
    await link(page, 'Ler a política de privacidade').click()
    await expect(page).toHaveURL('/privacidade')
    await expect(heading(page, 'Quanto tempo guardamos')).toBeVisible()
    // Sem nome e contato configurados, a página diz que faltam.
    await expect(page.getByText(/O nome de quem responde .* aparecerão aqui/)).toBeVisible()
    await expectAccessible(page)
    await shot(page, `privacidade-${colorScheme}`)
    await page.setViewportSize({ width: 320, height: 640 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
    expect(errors).toEqual([])
  })

test('texto novo: o app espera o aceite, e quem recusa ainda leva os dados', async ({ page }) => {
  test.slow()
  const errors = watchErrors(page)
  const email = await register(page)
  await outdate(email)
  for (const path of ['/orbitas', '/voce', '/voce/perfil', '/voce/seguranca', '/orbitas/nova']) {
    await page.goto(path)
    await expect(page).toHaveURL('/aceite')
  }
  await expect(heading(page, 'Os textos mudaram')).toBeVisible()
  await expectAccessible(page)
  await shot(page, 'aceite')
  await page.emulateMedia({ colorScheme: 'dark' })
  await expectAccessible(page)
  await shot(page, 'aceite-escuro')

  const file = page.waitForEvent('download')
  await link(page, 'Baixar meus dados').click()
  expect((await file).suggestedFilename()).toMatch(/^orbitu-meus-dados-/)
  await link(page, 'Excluir minha conta').click()
  await expect(heading(page, 'Excluir sua conta')).toBeVisible()
  await expect(page).toHaveURL('/voce/seguranca/excluir')

  await page.goto('/aceite')
  await button(page, 'Aceitar e continuar').click()
  await expect(page.getByText('Aceite os termos para continuar.')).toBeVisible()
  await page.getByLabel(/Li e aceito/).check()
  await button(page, 'Aceitar e continuar').click()
  await expect(page).toHaveURL('/orbitas')
  await page.goto('/aceite')
  await expect(page).toHaveURL('/orbitas')
  expect(errors).toEqual([])
})

test('link de dados: baixa e exclui sem entrar', async ({ page, browser }) => {
  test.slow()
  const email = await register(page)
  const output = execFileSync(
    process.execPath,
    ['scripts/ops/moderation.mjs', 'data-link', email, 'pedido feito pelo contato', '--confirm'],
    {
      env: {
        ...process.env,
        OPS_ENV_FILE: 'ausente',
        BETA_DATABASE_URL_DIRECT: testEnv.DATABASE_URL,
      },
    },
  ).toString()
  const hash = /#token=[\w-]+/.exec(output)![0]
  const context = await browser.newContext({ extraHTTPHeaders: { 'x-forwarded-for': ip() } })
  const visitor = await context.newPage()
  const errors = watchErrors(visitor)
  await visitor.goto(`/seus-dados${hash}`)
  await expect(heading(visitor, 'Seus dados')).toBeVisible()
  await expectAccessible(visitor)
  await shot(visitor, 'link-de-dados')
  const file = visitor.waitForEvent('download')
  await button(visitor, 'Baixar meus dados').click()
  expect((await file).suggestedFilename()).toMatch(/^orbitu-meus-dados-/)
  await expect(visitor.getByText('Arquivo baixado.')).toBeVisible()

  await button(visitor, 'Excluir conta').click()
  await expect(visitor.getByText('Marque para confirmar.')).toBeVisible()
  await visitor.getByLabel('Entendi que não dá para desfazer').check()
  await button(visitor, 'Excluir conta').click()
  await expect(visitor).toHaveURL('/conta-excluida')
  expect(errors).toEqual([])

  await visitor.goto(`/seus-dados${hash}`)
  await button(visitor, 'Baixar meus dados').click()
  await expect(visitor.getByText(/Este link não vale mais/)).toBeVisible()
  await context.close()
})
