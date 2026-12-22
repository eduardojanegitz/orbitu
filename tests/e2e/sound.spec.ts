import { expect, test, type Page } from '@playwright/test'
import { awake } from './checks'
import { button, ip, makePair, register } from './journey'

test.beforeEach(({ page }) => page.setExtraHTTPHeaders({ 'x-forwarded-for': ip() }))

/**
 * Registra o que o navegador tocaria e vibraria, sem tocar nada: cada nota como forma de onda e
 * frequência, e cada vibração como o padrão pedido.
 */
async function listen(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { heard: string[]; contexts: number }
    w.heard = []
    w.contexts = 0
    const Real = window.AudioContext
    window.AudioContext = class extends Real {
      constructor() {
        super()
        w.contexts++
      }
      createOscillator() {
        const oscillator = super.createOscillator()
        const set = oscillator.frequency.setValueAtTime.bind(oscillator.frequency)
        oscillator.frequency.setValueAtTime = (value, time) => {
          w.heard.push(`${oscillator.type} ${value}`)
          return set(value, time)
        }
        return oscillator
      }
    }
    navigator.vibrate = (pattern) => (w.heard.push(`vibra ${JSON.stringify(pattern)}`), true)
  })
}
const heard = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as { heard: string[]; contexts: number }
    const all = { heard: w.heard, contexts: w.contexts }
    w.heard = []
    return all
  })

const VOTES = ['Curtir', 'Talvez', 'Não curtir']

test('desligados, nada toca nem vibra; ligados, os três votos soam iguais', async ({ page }) => {
  await listen(page)
  await register(page, { destination: '/treino' })
  await page.goto('/treino')
  await button(page, 'Curtir').waitFor()
  await expect(page.locator('html')).toHaveAttribute('data-sound', 'off')
  for (const vote of VOTES.slice(0, 2)) await button(page, vote).click()
  expect(await heard(page)).toEqual({ heard: [], contexts: 0 })

  await page.goto('/voce/preferencias')
  const sound = page.getByRole('switch', { name: 'Sons' })
  const haptics = page.getByRole('switch', { name: 'Vibração' })
  await expect(sound).not.toBeChecked()
  await expect(haptics).not.toBeChecked()
  // As duas gravações vão em fila; recarregar antes da segunda chegar perderia a última.
  const saved = (body: string) =>
    page.waitForResponse(
      (r) => r.url().endsWith('/api/account/preferences') && r.request().postData() === body,
    )
  await Promise.all([saved('{"sound":true}'), sound.check()])
  await Promise.all([saved('{"haptics":true}'), haptics.check()])
  // A chave toca uma amostra: fica sabendo na hora como é.
  expect((await heard(page)).heard.length).toBeGreaterThan(0)
  await page.reload()
  await expect(sound).toBeChecked()
  await expect(haptics).toBeChecked()

  await page.goto('/treino')
  const each: string[][] = []
  for (const vote of VOTES) {
    await button(page, vote).click()
    // Só o próprio voto, antes de qualquer comemoração.
    each.push((await heard(page)).heard.slice(0, 3))
  }
  expect(each[0]).toEqual(['sine 660', 'sine 1320', 'vibra [12]'])
  expect(each[1]).toEqual(each[0])
  expect(each[2]).toEqual(each[0])
})

test('os três segredos respondem a toque e teclado, e não mudam nada', async ({
  page,
  browser,
}) => {
  await listen(page)
  // Conta as animações pedidas ao símbolo: em máquina lenta, elas acabam antes de o teste olhar.
  await page.addInitScript(() => {
    const w = window as unknown as { moved: number }
    w.moved = 0
    const real = Element.prototype.animate
    Element.prototype.animate = function (frames, options) {
      if (this.closest('.meeting-symbol') && frames && 'translate' in frames) w.moved++
      return real.call(this, frames, options)
    }
  })
  await page.context().addCookies([{ name: 'sound', value: 'on', url: 'http://localhost:3100' }])
  // Som sem rastro: tocar não pede nada ao servidor.
  const sent: string[] = []
  page.on('request', (request) => {
    if (request.method() !== 'GET' || new URL(request.url()).pathname.startsWith('/api/'))
      sent.push(`${request.method()} ${request.url()}`)
  })
  // Cinco cutucadas seguidas no Planeta.
  await page.goto('/')
  const planet = button(page, 'Cutucar o Giro')
  await awake(planet)
  await planet.scrollIntoViewIfNeeded()
  const at = (await planet.boundingBox())!
  // Direto no ponto: `click` esperaria o mascote parar, e em máquina lenta a sequência se perderia.
  for (let i = 0; i < 5; i++) await page.mouse.click(at.x + at.width / 2, at.y + at.height / 2)
  await expect(page.getByRole('status').filter({ hasText: 'Assim ele fica tonto.' })).toBeVisible()

  // O símbolo: Enter pelo teclado, ou segurar com o dedo.
  const symbol = button(page, 'Símbolo do Orbitu: dois mundos que se encontram')
  await symbol.focus()
  await page.keyboard.press('Enter')
  const box = (await symbol.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.waitForTimeout(800)
  await page.mouse.up()
  // Dois mundos a cada vez: uma pelo Enter, outra por segurar.
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { moved: number }).moved))
    .toBe(4)
  // Com o som ligado, cada segredo tem o seu.
  expect((await heard(page)).heard.length).toBeGreaterThan(10)
  expect(sent).toEqual([])

  // Um dos planetas do horizonte do céu.
  const { guest, orbit } = await makePair(page, browser)
  const ids = (await (await guest.request.get(`/api/orbits/${orbit}/deck`)).json()).cards.map(
    ({ id }: { id: string }) => id,
  )
  for (const who of [page, guest])
    expect(
      await who.evaluate(
        async ([path, itemId]) =>
          (
            await fetch(path!, {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ itemId, value: 'LIKE' }),
            })
          ).status,
        [`/api/orbits/${orbit}/votes`, ids[0]],
      ),
    ).toBe(200)
  await page.goto(`/orbitas/${orbit}/nossos/ceu`)
  const sky = page.locator('.sky')
  await button(page, 'Cutucar o planeta 1 do horizonte').click()
  await expect(sky.locator('.comet')).toHaveCount(1)
  await page.keyboard.press('Enter')
  await expect(sky.locator('.comet')).toHaveCount(1)
})
