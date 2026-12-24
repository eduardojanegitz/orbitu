import { expect, test, type Page } from '@playwright/test'
import { fileReport, grantRole } from '../support/staff'
import { expectAccessible, watchErrors } from './checks'
import { button, heading, ip, link, makePair } from './journey'
import { enterPanel, turnOnTwoFactor } from './panel'

test.beforeEach(({ page }) => page.setExtraHTTPHeaders({ 'x-forwarded-for': ip() }))

const year = new Date().getFullYear() + 1
const post = (page: Page, path: string, body: object) =>
  page.evaluate(
    async ([path, body]) =>
      (
        await fetch(path, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body,
        })
      ).status,
    [path, JSON.stringify(body)] as const,
  )

/** Uma dupla com match, plano, conversa e uma palavra comprida. */
async function scene(teo: Page, browser: Parameters<typeof makePair>[1]) {
  const { guest: lia, orbit } = await makePair(teo, browser)
  const deck = await lia.request.get(`/api/orbits/${orbit}/deck`)
  const { cards } = (await deck.json()) as { cards: { id: string; title: string }[] }
  const { id, title } = cards[0]!
  const act = async (who: Page, action: string, body: object) =>
    expect(await post(who, `/api/orbits/${orbit}/${action}`, body)).toBe(200)
  for (const who of [teo, lia]) await act(who, 'votes', { itemId: id, value: 'LIKE' })
  for (const who of [teo, lia]) await act(who, 'votes', { itemId: cards[1]!.id, value: 'LIKE' })
  const plan = { itemId: id, time: '20:00', timeZone: 'America/Sao_Paulo', revision: null }
  await act(lia, 'plan', { ...plan, date: `${year}-03-10`, remind: true })
  for (const text of ['Pipoca doce ou salgada?', `k${'kkkkkkkkkk'.repeat(8)}`])
    await act(lia, 'messages', { clientId: crypto.randomUUID(), text })
  // Um universo da órbita com nome no limite, um item de cada pessoa.
  const created = await post(lia, `/api/orbits/${orbit}/universes`, {
    name: `Restaurantes para ir ${'juntos '.repeat(8)}`.slice(0, 80),
    description: 'Lugares que a gente sempre fala e nunca vai.',
    cover: 'plate',
  })
  expect(created).toBe(200)
  const universe = (await (await teo.request.get(`/orbitas/${orbit}/universos`)).text()).match(
    /universos\/([0-9a-f-]{36})/,
  )![1]!
  await act(lia, 'universes/items', { universeId: universe, title: 'Cantina', description: '' })
  await act(teo, 'universes/items', {
    universeId: universe,
    title: 'Pastelaria da feira de domingo',
    description: 'Pastel de queijo, caldo de cana e uma conversa comprida.',
  })
  return { lia, orbit, id, title, universe }
}

/** Texto que sai da própria caixa, cortado ou por cima do vizinho, e peças que se cobrem. */
const broken = (page: Page) =>
  page.evaluate(() => {
    const spilled = [...document.querySelectorAll<HTMLElement>('body *')]
      .filter((el) => {
        const { overflowX, overflowY, display } = getComputedStyle(el)
        const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim())
        // Só para leitor de tela: tem 1 px de propósito. Elemento de linha não tem largura própria.
        if (!hasText || display === 'inline' || el.closest('.sr-only, [aria-hidden]')) return false
        // Reticências avisam o corte, e o nome inteiro está na lista de órbitas.
        if (el.matches('.orbit-chip .label')) return false
        return (
          (overflowX !== 'auto' && el.scrollWidth > el.clientWidth + 1) ||
          (['hidden', 'clip'].includes(overflowY) && el.scrollHeight > el.clientHeight + 1)
        )
      })
      .map((el) => `sai da caixa: ${el.className} ${el.textContent!.slice(0, 30)}`)
    // Título espremido pelos vizinhos, quebrado a cada duas ou três letras.
    const squeezed = [...document.querySelectorAll<HTMLElement>('h1, h2, h3')]
      .filter(
        (el) =>
          el.getClientRects().length && !el.closest('.sr-only') && el.textContent!.length > 12,
      )
      .filter((el) => el.clientWidth < 4 * parseFloat(getComputedStyle(el).fontSize))
      .map((el) => `espremido: ${el.textContent}`)
    const box = (name: string) => document.querySelector(name)?.getBoundingClientRect()
    const covered = [
      ['.composer', '.nav-orbit'],
      ['.card-copy .tag', '.card-copy h1'],
    ].filter(([one, two]) => {
      const [a, b] = [box(one!), box(two!)]
      // A etiqueta é um pouco girada: a caixa dela passa alguns pixels do desenho.
      return (
        a &&
        b &&
        a.bottom > b.top + 8 &&
        b.bottom > a.top + 8 &&
        a.right > b.left &&
        b.right > a.left
      )
    })
    return [...spilled, ...squeezed, ...covered.map((pair) => pair.join(' cobre '))]
  })

const ADJUST = {
  // Com uma folga de 3% na letra: cada sistema desenha a fonte com uma largura um pouco diferente.
  'tela de 320 px': async (page: Page) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await page.evaluate(() => void (document.documentElement.style.letterSpacing = '.03em'))
  },
  // Escala do texto do navegador ou do aparelho.
  'texto em 200%': async (page: Page) =>
    page.evaluate(() => void (document.documentElement.style.fontSize = '200%')),
  // WCAG 1.4.12, com os valores do critério.
  'texto espaçado': async (page: Page) =>
    page.evaluate(() => {
      const sheet = new CSSStyleSheet()
      sheet.replaceSync(
        '* { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important }',
      )
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]
    }),
}

test('as telas da fase cabem em tela estreita, com texto ampliado e espaçado', async ({
  page: teo,
  browser,
}, info) => {
  test.setTimeout(240_000)
  const { orbit, id, universe } = await scene(teo, browser)
  const at = `/orbitas/${orbit}`
  const screens: [string, string, ((page: Page) => Promise<unknown>)?][] = [
    ['orbitas', '/orbitas'],
    ['orbita', at],
    ['ajustes', `${at}/ajustes`],
    ['descobrir', `${at}/descobrir`],
    ['explorar', `${at}/explorar`],
    ['votos', `${at}/votos`],
    ['nossos', `${at}/nossos`],
    ['plano', `${at}/nossos/${id}`],
    ['formulario', `${at}/nossos/${id}`, (page) => button(page, 'Mudar plano').click()],
    ['ceu', `${at}/nossos/ceu`, (page) => page.locator('.sky-star').first().click()],
    [
      'surpresa',
      `${at}/nossos/surpresa`,
      async (page) => {
        await button(page, 'Ver qual é').click()
        await expect(page.getByRole('article')).toBeFocused()
      },
    ],
    ['conversa', `${at}/chat`],
    [
      'reagir',
      `${at}/chat`,
      (page) =>
        page
          .getByRole('button', { name: /^Opções da mensagem/ })
          .last()
          .click(),
    ],
    ['notificacoes', '/voce/notificacoes'],
    ['planeta', '/voce/planeta'],
    ['preferencias', '/voce/preferencias'],
    ['instalar', '/voce/instalar'],
    ['sem-internet', '/sem-internet'],
    ['denunciar', `${at}/denunciar`],
    ['universos', `${at}/universos`],
    ['universo', `${at}/universos/${universe}`],
    ['editar-item', `${at}/universos/${universe}`, (page) => button(page, 'Editar').click()],
  ]
  for (const [mode, adjust] of Object.entries(ADJUST)) {
    for (const [name, path, act] of screens) {
      await test.step(`${name}, ${mode}`, async () => {
        await teo.goto(path)
        await adjust(teo)
        await act?.(teo)
        await expectAccessible(teo)
        expect(await broken(teo), `${name}, ${mode}`).toEqual([])
        if (process.env.SHOTS)
          await teo.screenshot({
            path: `${process.env.SHOTS}/${info.project.name}-${mode.replaceAll(' ', '-')}-${name}.png`,
          })
      })
    }
    if (mode === 'tela de 320 px' && info.project.use.viewport)
      await teo.setViewportSize(info.project.use.viewport)
  }
})

test('o painel cabe em tela estreita, com texto ampliado e espaçado', async ({
  page: teo,
  browser,
}, info) => {
  test.setTimeout(240_000)
  const { orbit } = await makePair(teo, browser)
  const { report, teoEmail, liaId } = await fileReport(orbit)
  const uri = await turnOnTwoFactor(teo)
  for (const role of ['MODERATION', 'ADMINISTRATION', 'EDITOR']) await grantRole(teoEmail, role)
  await enterPanel(teo, uri)
  await teo.goto('/admin/catalogo')
  const universe = await teo.getByRole('link', { name: /Série de teste/ }).getAttribute('href')
  const read = async (page: Page) => {
    const excerpts = page.getByRole('region', { name: 'Trechos da conversa' })
    await excerpts.getByLabel('Motivo').fill('conferir o que foi relatado')
    await excerpts.getByRole('button', { name: 'Ler os trechos' }).click()
    await expect(excerpts.getByText('trecho ofensivo copiado')).toBeVisible()
  }
  const screens: [string, ((page: Page) => Promise<unknown>)?][] = [
    ['/admin'],
    ['/admin/papeis'],
    ['/admin/registro'],
    ['/admin/denuncias'],
    [`/admin/denuncias/${report}`, read],
    ['/admin/contas'],
    [`/admin/contas/${liaId}`],
    ['/admin/catalogo'],
    [universe!],
    ['/admin/metricas'],
    ['/admin/saude'],
  ]
  for (const [mode, adjust] of Object.entries(ADJUST)) {
    for (const [path, act] of screens) {
      await test.step(`${path}, ${mode}`, async () => {
        await teo.goto(path)
        await adjust(teo)
        await act?.(teo)
        await expectAccessible(teo)
        expect(await broken(teo), `${path}, ${mode}`).toEqual([])
      })
    }
    if (mode === 'tela de 320 px' && info.project.use.viewport)
      await teo.setViewportSize(info.project.use.viewport)
  }
})

/** Anda com Tab até o foco chegar ao elemento, como quem não usa mouse. */
async function tabTo(page: Page, name: RegExp, role = /^(a|button|input|textarea|select)$/i) {
  const look = () =>
    page.evaluate(() => {
      const el = document.activeElement as HTMLInputElement
      const { top, bottom, width } = el.getBoundingClientRect()
      const middle = document.elementFromPoint(
        el.getBoundingClientRect().left + width / 2,
        (top + bottom) / 2,
      )
      return {
        tag: el.tagName,
        name: el.getAttribute('aria-label') ?? el.labels?.[0]?.textContent ?? el.textContent ?? '',
        // WCAG 2.4.11: o foco não pode ficar inteiro embaixo da barra fixa.
        hidden: el !== document.body && !(middle && (el.contains(middle) || middle.contains(el))),
        ring:
          // Título que recebe o foco por código só orienta o leitor de tela: não é um controle.
          el.tabIndex < 0 ||
          // No ícone do calendário e do relógio, quem marca o foco é o navegador.
          (el.matches('[type=date], [type=time]') && !el.matches(':focus-visible')) ||
          getComputedStyle(el).outlineStyle !== 'none' ||
          getComputedStyle(el).boxShadow !== 'none',
      }
    })
  for (let i = 0; i < 60; i++) {
    let focused = await look()
    // Em máquina lenta, a tela ainda pode estar rolando até o foco. Escondido de verdade continua.
    for (let wait = 0; focused.hidden && wait < 10; wait++) {
      await page.waitForTimeout(100)
      focused = await look()
    }
    if (focused.tag !== 'BODY') {
      expect(focused.hidden, `foco escondido em "${focused.name.trim().slice(0, 40)}"`).toBe(false)
      expect(focused.ring, `sem marca de foco em "${focused.name.trim().slice(0, 40)}"`).toBe(true)
    }
    if (role.test(focused.tag) && name.test(focused.name.trim())) return
    await page.keyboard.press('Tab')
  }
  throw new Error(`O Tab não chegou a ${name}`)
}

/** O que o leitor de tela lê ao chegar: o nome da tela, um título principal e onde a pessoa está. */
test('quem ouve a tela sabe onde está, e o voto e a mensagem são anunciados', async ({
  page: teo,
  browser,
}) => {
  test.slow()
  const { lia, orbit, id, universe } = await scene(teo, browser)
  const at = `/orbitas/${orbit}`
  const titles = new Map<string, string>()
  for (const path of [
    '/orbitas',
    at,
    `${at}/descobrir`,
    `${at}/votos`,
    `${at}/talvez`,
    `${at}/nossos`,
    `${at}/nossos/${id}`,
    `${at}/nossos/ceu`,
    `${at}/nossos/surpresa`,
    `${at}/chat`,
    `${at}/universos`,
    `${at}/universos/${universe}`,
    `${at}/denunciar`,
    '/voce',
    '/voce/perfil',
    '/voce/preferencias',
    '/voce/notificacoes',
    '/voce/planeta',
    '/voce/instalar',
    '/voce/seguranca',
    '/voce/seguranca/excluir',
  ]) {
    await teo.goto(path)
    await expect(teo, path).toHaveTitle(/\S/)
    await expect(teo.getByRole('main'), path).toHaveCount(1)
    await expect(teo.getByRole('heading', { level: 1 }), path).toHaveCount(1)
    const title = await teo.title()
    expect(titles.get(title), `${path} repete o título "${title}"`).toBeUndefined()
    titles.set(title, path)
    // Nível de título pulado, como do 1 para o 3, faz parecer que falta uma parte.
    const levels = await teo.evaluate(() =>
      [...document.querySelectorAll('h1, h2, h3, h4')]
        .filter((el) => el.getClientRects().length && !el.closest('[inert], [aria-hidden=true]'))
        .map((el) => Number(el.tagName[1])),
    )
    const skipped = levels.filter((level, i) => level > (levels[i - 1] ?? level) + 1)
    expect(skipped, `${path}: ${levels.join(' ')}`).toEqual([])
  }

  await teo.goto(`${at}/descobrir`)
  const card = teo.locator('[data-position="0"]').getByRole('heading')
  const first = await card.innerText()
  await button(teo, 'Talvez').click()
  await expect(card).not.toHaveText(first)
  const next = await card.innerText()
  const spoken = teo.locator('.stage [aria-live]')
  await expect(spoken).toContainText(first)
  await expect(spoken).toContainText(next)

  await teo.goto(`${at}/chat`)
  await teo.waitForLoadState('networkidle')
  const body = { clientId: crypto.randomUUID(), text: 'chegou agora' }
  expect(await post(lia, `/api/orbits/${orbit}/messages`, body)).toBe(200)
  await expect(teo.locator('[role=status].sr-only')).toHaveText(/1 nova mensagem/)
})

test('só com o teclado: do match ao plano, à conversa e à reação', async ({
  page: teo,
  browser,
}) => {
  test.slow()
  const { orbit, title } = await scene(teo, browser)
  const errors = watchErrors(teo)
  const { keyboard } = teo
  await teo.goto(`/orbitas/${orbit}/descobrir`)
  await tabTo(teo, /^Nossos/)
  await keyboard.press('Enter')
  await expect(teo).toHaveURL(/nossos$/)
  await expect(link(teo, title)).toBeVisible()
  await tabTo(teo, new RegExp(`^${title}$`))
  await keyboard.press('Enter')
  await expect(teo.getByRole('heading', { level: 1, name: title })).toBeVisible()

  await tabTo(teo, /^Mudar plano$/)
  await keyboard.press('Enter')
  // Escape não existe no formulário: "Cancelar" devolve o foco ao título do plano.
  await tabTo(teo, /^Cancelar$/)
  await keyboard.press('Enter')
  await expect(heading(teo, 'Quando vai ser?')).toBeFocused()
  await tabTo(teo, /^Desmarcar$/)
  await keyboard.press('Enter')
  await expect(teo.getByRole('button', { name: 'Manter plano' })).toBeFocused()
  await keyboard.press('Escape')
  await expect(teo.getByRole('dialog')).toHaveCount(0)
  await expect(button(teo, 'Desmarcar')).toBeFocused()

  await tabTo(teo, /^Ver na conversa$/)
  await keyboard.press('Enter')
  await expect(heading(teo, 'Conversa')).toBeVisible()
  await tabTo(teo, /^Opções da mensagem de Lia.*/)
  await keyboard.press('Enter')
  await tabTo(teo, /^Amei$/)
  await keyboard.press('Enter')
  await expect(teo.locator('.reaction')).toHaveText(/Amei\s*Você/)
  await tabTo(teo, /^Mensagem$/)
  await keyboard.type('escrito sem mouse')
  await tabTo(teo, /^Enviar$/)
  await keyboard.press('Enter')
  await expect(
    teo.locator('.message').filter({ hasText: 'escrito sem mouse' }).locator('time'),
  ).toBeVisible()
  expect(errors).toEqual([])
})

test('com menos movimento, nada anda sozinho; em alto contraste, tudo continua visível', async ({
  page: teo,
  browser,
}, info) => {
  test.slow()
  const { orbit, id } = await scene(teo, browser)
  await teo.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'active' })
  for (const path of ['nossos', `nossos/${id}`, 'chat']) {
    await teo.goto(`/orbitas/${orbit}/${path}`)
    await teo.waitForLoadState('networkidle')
    const moving = await teo.evaluate(() =>
      document
        .getAnimations()
        .filter(
          ({ playState, effect }) =>
            playState === 'running' && Number(effect?.getComputedTiming().duration) > 100,
        )
        .map((each) => String((each as CSSAnimation).animationName)),
    )
    expect(moving, path).toEqual([])
    // Ícone ou botão que só se distingue pela cor de fundo some no alto contraste.
    const lost = await teo.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('button, a, input, [role=switch]')]
        .filter((el) => el.getClientRects().length && !el.closest('.sr-only'))
        .filter((el) => {
          const style = getComputedStyle(el)
          const bordered = style.borderTopStyle !== 'none' && style.borderTopWidth !== '0px'
          return !bordered && !el.textContent!.trim() && !el.querySelector('svg, img')
        })
        .map((el) => el.outerHTML.slice(0, 80)),
    )
    expect(lost, path).toEqual([])
    if (process.env.SHOTS)
      await teo.screenshot({
        path: `${process.env.SHOTS}/${info.project.name}-contraste-${path.replace('/', '-').slice(0, 8)}.png`,
      })
  }
})
