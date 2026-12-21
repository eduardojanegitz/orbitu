import { readdirSync, readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { Client } from 'pg'
import { can, ROLES, type Permission, type Role } from '@/modules/staff/rules'
import { fileReport, grantRole } from '../support/staff'
import { testEnv } from '../support/test-env'
import { enterPanel, turnOnTwoFactor } from './panel'
import { ip, makePair, otherDevice, register } from './journey'

/** Prova da Fase 05 (ADR 0041). Telas encontradas pelo código: tela nova entra sozinha. */
const SCREENS = (readdirSync('src/app/admin', { recursive: true }) as string[])
  .map((file) => file.replace(/\\/g, '/'))
  .filter((file) => file.endsWith('page.tsx'))
  .map((file) => ({
    path: `/admin/${file.replace(/\/?page\.tsx$/, '')}`.replace(/\/$/, ''),
    permission: (readFileSync(`src/app/admin/${file}`, 'utf8').match(
      /requireStaffPage\(\s*'(\w+)'/,
    )?.[1] ?? 'panel') as Permission,
  }))

test.beforeEach(({ page }) => page.setExtraHTTPHeaders({ 'x-forwarded-for': ip() }))

async function query<T>(sql: string, values: unknown[] = []) {
  const db = new Client({ connectionString: testEnv.DATABASE_URL })
  await db.connect()
  try {
    return (await db.query(sql, values)).rows as T[]
  } finally {
    await db.end()
  }
}

/** Uma pessoa nova, com os papéis dados e já dentro do painel. */
async function staffer(page: Page, roles: readonly Role[]) {
  const email = await register(page, { name: 'Equipe' })
  const uri = await turnOnTwoFactor(page)
  for (const role of roles) await grantRole(email, role)
  await enterPanel(page, uri)
  const [row] = await query<{ id: string }>('SELECT id FROM "user" WHERE email = $1', [email])
  return row!.id
}

test('o painel não enxerga o que é privado, e cada papel só abre o que pode', async ({
  page: teo,
  browser,
}) => {
  test.slow()
  test.setTimeout(300_000)
  const { guest: lia, orbit } = await makePair(teo, browser)
  const mark = `marca${crypto.randomUUID().slice(0, 8)}`
  const call = (who: Page, path: string, body: object) =>
    who.evaluate(
      async ([path, body]) => {
        const response = await fetch(path, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body,
        })
        return { status: response.status, data: await response.json() }
      },
      [`/api/orbits/${orbit}/${path}`, JSON.stringify(body)] as const,
    )
  // Segredos da dupla: conversa, universo da órbita, itens, votos e um match.
  expect(
    (await call(teo, 'messages', { clientId: crypto.randomUUID(), text: `${mark}-conversa` }))
      .status,
  ).toBe(200)
  const universe = await call(lia, 'universes', {
    name: `${mark}-universo`,
    description: `${mark}-descricao`,
    cover: 'book',
  })
  const item = await call(lia, 'universes/items', {
    universeId: universe.data.id,
    title: `${mark}-item`,
    description: `${mark}-detalhe`,
  })
  for (const who of [lia, teo])
    expect((await call(who, 'votes', { itemId: item.data.id, value: 'LIKE' })).status).toBe(200)
  const deck = await (await lia.request.get(`/api/orbits/${orbit}/deck`)).json()
  expect((await call(lia, 'votes', { itemId: deck.cards[0].id, value: 'MAYBE' })).status).toBe(200)
  const { report, liaId } = await fileReport(orbit)
  const [teoRow] = await query<{ id: string }>(
    `SELECT user_id AS id FROM orbit_member WHERE orbit_id = $1 AND user_id <> $2`,
    [orbit, liaId],
  )
  const [catalogRow] = await query<{ id: string }>(
    `SELECT id FROM universe WHERE source = 'TMDB' ORDER BY created_at LIMIT 1`,
  )
  const [teoId, catalog] = [teoRow!.id, catalogRow!.id]
  const concrete = (path: string) => {
    const ids: Record<string, string[]> = {
      '/admin/catalogo/[id]': [`/admin/catalogo/${catalog}`],
      '/admin/contas/[id]': [`/admin/contas/${liaId}`, `/admin/contas/${teoId}`],
      '/admin/denuncias/[id]': [`/admin/denuncias/${report}`],
    }
    if (path.includes('[')) {
      expect(ids[path], `tela nova com parâmetro: ${path}`).toBeDefined()
      return ids[path]!
    }
    return [path]
  }
  const paths = SCREENS.flatMap(({ path, permission }) =>
    concrete(path).map((url) => ({ url, permission })),
  )
  expect(paths.length).toBeGreaterThanOrEqual(12)

  // Quatro papéis, uma pessoa cada: abre o que pode, recebe 404 no resto, e a recusa fica anotada.
  for (const role of ROLES) {
    const device = await otherDevice(browser)
    const id = await staffer(device, [role])
    const denied = async () =>
      Number(
        (
          await query<{ count: string }>(
            `SELECT count(*) FROM audit_entry WHERE actor_id = $1 AND action = 'panel.denied'`,
            [id],
          )
        )[0]!.count,
      )
    let expected = await denied()
    for (const { url, permission } of paths) {
      const status = (await device.request.get(url)).status()
      const allowed = can([role], permission)
      expect(status, `${role} ${url}`).toBe(allowed ? 200 : 404)
      if (!allowed) expected++
    }
    expect(await denied(), role).toBe(expected)
    await device.context().close()
  }

  // Quem tem todos os papéis abre todas as telas: nenhuma marca, id de universo ou item da órbita.
  const admin = await otherDevice(browser)
  await staffer(admin, ROLES)
  const received: string[] = []
  admin.on('response', async (response) => {
    if (!response.url().startsWith(testEnv.APP_URL)) return
    received.push(await response.text().catch(() => ''))
  })
  for (const { url } of paths) {
    await admin.goto(url)
    await expect(admin.getByRole('heading', { level: 1 })).toBeVisible()
    received.push(await admin.content())
  }
  const everything = received.join('\n')
  for (const secret of [mark, universe.data.id, item.data.id])
    expect(everything, secret).not.toContain(secret)
  // Abrir a conta de alguém também fica no registro.
  for (const person of [liaId, teoId])
    expect(
      await query(`SELECT 1 FROM audit_entry WHERE action = 'account.view' AND target_id = $1`, [
        person,
      ]),
    ).not.toHaveLength(0)

  // A exceção: trechos da denúncia, só com motivo, e registrados antes de aparecer.
  await admin.goto(`/admin/denuncias/${report}`)
  const excerpts = admin.getByRole('region', { name: 'Trechos da conversa' })
  await excerpts.getByLabel('Motivo').fill('conferir o que foi relatado')
  await excerpts.getByRole('button', { name: 'Ler os trechos' }).click()
  await expect(excerpts.getByText('trecho ofensivo copiado')).toBeVisible()
  const read = await query(
    `SELECT 1 FROM audit_entry WHERE action = 'report.read' AND target_id = $1`,
    [report],
  )
  expect(read).toHaveLength(1)
})
