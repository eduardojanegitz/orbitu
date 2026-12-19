import assert from 'node:assert/strict'
import { after, before, beforeEach, test } from 'node:test'
import { SECRET, startApp, startWorker, until } from './worker.ts'

const PORT = 3195
let app: Awaited<ReturnType<typeof startApp>>
let worker: Awaited<ReturnType<typeof startWorker>>
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

before(async () => {
  app = await startApp()
  worker = await startWorker(app.url, PORT)
})
beforeEach(() => {
  app.calls.length = app.answers.length = 0
})
after(async () => {
  await worker?.stop()
  app?.stop()
})

test('chama uma vez, na hora, só com o código e o segredo', async () => {
  const code = crypto.randomUUID()
  const at = Date.now() + 1500
  assert.equal(await worker.put({ code, at }), 204)
  await until(() => app.calls.length > 0, 8000)
  await pause(3000)
  assert.equal(app.calls.length, 1)
  const [call] = app.calls
  assert.deepEqual({ ...call, at: 0 }, { at: 0, code, authorization: `Bearer ${SECRET}` })
  assert.ok(call!.at >= at - 5 && call!.at < at + 3000, `atraso de ${call!.at - at} ms`)
})

test('repetir o pedido não cria outro, e vale a última hora', async () => {
  const code = crypto.randomUUID()
  await worker.put({ code, at: Date.now() + 1000 })
  const at = Date.now() + 3000
  await worker.put({ code, at })
  await until(() => app.calls.length > 0, 8000)
  await pause(1500)
  assert.equal(app.calls.length, 1)
  assert.ok(app.calls[0]!.at >= at - 5)
})

test('tenta de novo em erro e em desvio, sem seguir o desvio', async () => {
  app.answers.push(503, 307)
  const code = crypto.randomUUID()
  await worker.put({ code, at: Date.now() })
  await until(() => app.calls.length === 3, 25_000)
  await pause(1000)
  assert.deepEqual(
    app.calls.map((call) => call.code),
    [code, code, code],
  )
})

test('recusa quem não tem o segredo e pedidos malformados', async () => {
  const good = { code: crypto.randomUUID(), at: Date.now() }
  assert.equal(await worker.put(good, 'Bearer errado'), 401)
  assert.equal(await worker.put(good, ''), 401)
  for (const bad of [null, {}, { ...good, code: 'x' }, { ...good, at: '1' }, { ...good, at: 1e15 }])
    assert.equal(await worker.put(bad), 400)
  assert.equal((await fetch(`${worker.url}/reminders`)).status, 405)
  assert.equal((await fetch(worker.url)).status, 404)
  await pause(500)
  assert.equal(app.calls.length, 0)
})

test('o agendamento sobrevive ao reinício, e o atrasado toca ao voltar', async () => {
  const code = crypto.randomUUID()
  await worker.put({ code, at: Date.now() + 2000 })
  await worker.stop(true)
  await pause(2500)
  assert.equal(app.calls.length, 0)
  worker = await startWorker(app.url, PORT, worker.folder)
  await until(() => app.calls.length > 0, 10_000)
  assert.deepEqual(
    app.calls.map((call) => call.code),
    [code],
  )
})
