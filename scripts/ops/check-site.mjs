// Confere o site depois de publicar. Só lê páginas públicas, sem conta e sem gravar nada:
//   npm run site:check                      a versão deste computador, no site do teste
//   npm run site:check -- --search          espera os buscadores ligados (segunda etapa)
//   npm run site:check -- https://endereco  outro endereço
import { execFileSync } from 'node:child_process'
import { run } from './settings.mjs'

const PUBLIC = ['/', '/termos', '/privacidade', '/creditos']
const OPEN = ['/entrar', '/cadastro', '/recuperar-senha', '/seus-dados', '/sem-internet']
const MEMBERS = ['/orbitas', '/voce', '/voce/seguranca', '/aceite', '/treino']
const HIDDEN = ['/admin', '/admin/denuncias', '/design-system', '/dev/emails', '/nao-existe']
const REFUSED = ['/api/account/export', '/api/orbits/x/messages']
const FILES = [
  '/sw.js',
  '/manifest.webmanifest',
  '/icon-192.png',
  '/tmdb.svg',
  '/opengraph-image.png',
]
const HEADERS = {
  'content-security-policy':
    /script-src 'self' 'nonce-[^']+' 'strict-dynamic'.*frame-ancestors 'none'/,
  'strict-transport-security': /max-age=\d{7,}/,
  'x-content-type-options': /^nosniff$/,
  'x-frame-options': /^DENY$/,
  'cache-control': /no-store/,
}
const WAIT = 5 * 60_000

const args = process.argv.slice(2)
const search = args.includes('--search')
const site = new URL(args.find((arg) => arg.startsWith('http')) ?? 'https://orbitu-one.vercel.app')
  .origin

const failures = []
function check(name, good, seen = '') {
  console.log(`${good ? 'ok   ' : 'FALHA'} ${name}${good || !seen ? '' : `: ${seen}`}`)
  if (!good) failures.push(name)
}
const get = (path) =>
  fetch(site + path, { redirect: 'manual', signal: AbortSignal.timeout(20_000) })
const statusOf = async (path) => (await get(path)).status

async function waitForVersion() {
  const expected = execFileSync('git', ['rev-parse', 'HEAD']).toString().slice(0, 12)
  const limit =
    Date.now() + (process.env.SITE_CHECK_WAIT ? Number(process.env.SITE_CHECK_WAIT) : WAIT)
  for (;;) {
    const seen = await get('/api/version')
      .then((response) => response.json())
      .then((body) => body.version)
      .catch(() => 'sem resposta')
    if (seen === expected || Date.now() > limit)
      return check(`versão ${expected} no ar`, seen === expected, `no ar está ${seen}`)
    await new Promise((resolve) => setTimeout(resolve, 5_000))
  }
}

async function checkPage(path, indexed) {
  const response = await get(path)
  const html = await response.text()
  check(`${path} abre`, response.status === 200, response.status)
  for (const [name, pattern] of Object.entries(HEADERS))
    if (!pattern.test(response.headers.get(name) ?? '')) check(`${path} com ${name}`, false)
  const robots = /<meta name="robots" content="([^"]*)"/.exec(html)?.[1] ?? 'sem marcação'
  check(
    `${path} ${indexed ? 'nos' : 'fora dos'} buscadores`,
    indexed ? robots === 'index, follow' : robots.includes('noindex'),
    robots,
  )
}

await run(async () => {
  console.log(`Conferindo ${site}\n`)
  await waitForVersion()
  const health = await get('/api/health')
  check('banco responde', (await health.json()).status === 'ok', health.status)
  await Promise.all([
    ...PUBLIC.map((path) => checkPage(path, search)),
    ...OPEN.map((path) => checkPage(path, false)),
    ...MEMBERS.map(async (path) => {
      const response = await get(path)
      const to = response.headers.get('location') ?? ''
      check(
        `${path} pede entrada`,
        response.status === 307 && to.includes('/entrar'),
        `${response.status} ${to}`,
      )
    }),
    ...HIDDEN.map(async (path) => {
      const status = await statusOf(path)
      check(`${path} não existe`, status === 404, status)
    }),
    ...REFUSED.map(async (path) => {
      const status = await statusOf(path)
      check(`${path} recusa sem conta`, status === 401, status)
    }),
    ...FILES.map(async (path) => {
      const status = await statusOf(path)
      check(`${path} existe`, status === 200, status)
    }),
  ])
  if (failures.length) throw new Error(`${failures.length} falha(s). Se for grave, volte a versão.`)
  console.log('\nTudo certo. Falta conferir os testes no GitHub e entrar com a sua conta.')
})
