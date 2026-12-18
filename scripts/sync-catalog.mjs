// Sincroniza o catálogo agora, pelo app em execução: npm run dev e, em outro terminal, npm run catalog:sync.
// Lê APP_URL e CRON_SECRET do .env.local sem mostrar os valores.
import { readFileSync } from 'node:fs'

const env = Object.fromEntries(
  readFileSync('.env.local', 'utf8')
    .split(/\r?\n/)
    .filter((line) => /^[A-Z_]+=/.test(line))
    .map((line) => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1)]),
)
if (!env.CRON_SECRET) throw new Error('Preencha CRON_SECRET no .env.local (32 caracteres ou mais).')
const response = await fetch(`${env.APP_URL}/api/cron/catalog`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${env.CRON_SECRET}` },
})
console.log(response.status, await response.text())
process.exitCode = response.ok ? 0 : 1
