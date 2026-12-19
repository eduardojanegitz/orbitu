import { startApp, startWorker, until } from './worker.ts'

// O experimento, na máquina local: quanto os despertadores atrasam. A rede real não entra aqui.
const COUNT = 200
const app = await startApp()
const worker = await startWorker(app.url, 3195)
const due = new Map<string, number>()
for (let i = 0; i < COUNT; i++) {
  const code = crypto.randomUUID()
  const at = Date.now() + 5000 + Math.floor(Math.random() * 25_000)
  due.set(code, at)
  await worker.put({ code, at })
}
await until(() => app.calls.length >= COUNT, 60_000).catch(() => {})
const late = app.calls.map(({ code, at }) => at - due.get(code)!).sort((a, b) => a - b)
const at = (part: number) => late[Math.min(late.length - 1, Math.floor(late.length * part))]
console.log({
  pedidos: COUNT,
  chamadas: app.calls.length,
  repetidas: app.calls.length - new Set(app.calls.map(({ code }) => code)).size,
  menor: at(0),
  mediana: at(0.5),
  p99: at(0.99),
  maior: at(1),
})
await worker.stop()
app.stop()
