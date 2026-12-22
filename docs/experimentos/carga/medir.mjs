// Mede o que uma visita gasta e quantas duplas cabem ao mesmo tempo (ADR 0044). Só fala com
// localhost e só grava no banco temporário `orbitu_carga`, em um Postgres do tamanho do Neon gratuito:
//   docker run -d --rm --name orbitu-carga --cpus 0.25 --memory 1g -p 127.0.0.1:5434:5432 \
//     -e POSTGRES_USER=orbitu -e POSTGRES_PASSWORD=orbitu -e POSTGRES_DB=orbitu_carga postgres:17-alpine
//   aplicar as migrations nele, npm run build e node docs/experimentos/carga/medir.mjs 25 50
import { spawn } from 'node:child_process'
import { createHmac, randomUUID } from 'node:crypto'
import net from 'node:net'
import { chromium } from '@playwright/test'
import pg from 'pg'

const [DB_PORT, PROXY, PORT, PAIRS] = [5434, 5499, 3190, 1000]
const LEVELS = process.argv.slice(2).map(Number)
const SECRET = 'segredo-usado-somente-na-medicao-local'
const url = (port) => `postgresql://orbitu:orbitu@127.0.0.1:${port}/orbitu_carga`
const db = new pg.Pool({ connectionString: url(DB_PORT), max: 4 })
const one = async (sql) => Object.values((await db.query(sql)).rows[0])[0]
const size = async () => Number(await one('SELECT pg_database_size(current_database())'))

// --- mil duplas com um uso farto: 60% da série votada, 60 mensagens cada
if (!(await one('SELECT count(*)::int FROM orbit'))) {
  const universe = randomUUID()
  await db.query(
    `INSERT INTO universe (id, slug, kind, source, external_id, original_title, synced_at, published_at, category_id)
     VALUES ($1, 'friends', 'TV_SERIES', 'TMDB', '1668', 'Série', now(), now(),
       (SELECT id FROM category WHERE name = 'Séries'))`,
    [universe],
  )
  await db.query(
    `INSERT INTO item (id, universe_id, external_id, title, original_title, overview, original_overview,
       original_language, season, episode, runtime_minutes, image_path, updated_at)
     SELECT gen_random_uuid(), $1, n::text, 'Episódio número ' || n, 'Episode number ' || n,
       repeat('Sinopse de teste. ', 15), repeat('Test overview here. ', 14), 'en', n / 24 + 1, n % 24 + 1,
       22, '/imagem-de-teste-com-nome-' || n || '.jpg', now() FROM generate_series(1, 236) n`,
    [universe],
  )
  const empty = await size()
  await db.query(`
    INSERT INTO "user" (id, name, email, email_verified, created_at, updated_at, age_confirmed_at, terms_accepted_at, terms_version)
      SELECT 'u'||n, 'Pessoa', 'u'||n||'@example.com', true, now(), now(), now(), now(), '1' FROM generate_series(1, ${PAIRS * 2}) n`)
  await db.query(`
    INSERT INTO session (id, token, user_id, user_agent, expires_at, created_at, updated_at)
      SELECT 's'||n, 'token'||n, 'u'||n, repeat('x', 120), now() + interval '20 days', now(), now()
      FROM generate_series(1, ${PAIRS * 2}) n`)
  await db.query(`
    WITH o AS (INSERT INTO orbit (id, type, status, activated_at, pair_key)
      SELECT gen_random_uuid(), 'FRIENDS', 'ACTIVE', now(), n::text FROM generate_series(1, ${PAIRS}) n RETURNING id),
    n AS (SELECT id, row_number() OVER () AS n FROM o)
    INSERT INTO orbit_member (orbit_id, slot, user_id)
      SELECT id, 'A'::slot, 'u'||(2 * n - 1) FROM n UNION ALL SELECT id, 'B'::slot, 'u'||(2 * n) FROM n`)
  await db.query(`
    INSERT INTO vote (orbit_id, slot, item_id, value)
      SELECT m.orbit_id, m.slot, i.id, (ARRAY['LIKE','LIKE','DISLIKE','MAYBE'])[1 + floor(random() * 4)]::vote_value
      FROM orbit_member m CROSS JOIN item i WHERE random() < 0.6`)
  await db.query(`
    INSERT INTO match (id, orbit_id, item_id)
      SELECT gen_random_uuid(), orbit_id, item_id FROM vote WHERE value = 'LIKE' GROUP BY 2, 3 HAVING count(*) = 2`)
  await db.query(`
    INSERT INTO message (id, orbit_id, seq, kind, match_id)
      SELECT gen_random_uuid(), orbit_id, row_number() OVER (PARTITION BY orbit_id), 'MATCH', id FROM match`)
  await db.query(`
    INSERT INTO message (id, orbit_id, seq, kind, slot, client_id, text)
      SELECT gen_random_uuid(), o.id, 1000 + n, 'TEXT', (ARRAY['A','B'])[1 + n % 2]::slot, gen_random_uuid(),
        repeat('mensagem ', 7) FROM orbit o CROSS JOIN generate_series(1, 60) n`)
  await db.query('VACUUM ANALYZE')
  console.log(`Banco: ${((await size()) - empty) / PAIRS / 1024 | 0} KB por dupla`)
}

// --- o banco passa por aqui: conta o que sai dele e soma a ida e volta da mesma região
const traffic = { out: 0 }
const DELAY = 2
// O relógio do Windows arredonda 2 ms para 15: a fila confere a hora exata a cada volta.
const queue = []
const flush = () => {
  while (queue[0]?.at <= performance.now()) queue.shift().send()
  if (queue.length) setImmediate(flush)
}
const later = (send) => {
  queue.push({ at: performance.now() + DELAY, send })
  if (queue.length === 1) setImmediate(flush)
}
const proxy = net
  .createServer((client) => {
    const server = net.connect(DB_PORT, '127.0.0.1')
    client.setNoDelay(true)
    server.setNoDelay(true)
    client.on('data', (data) => later(() => server.writable && server.write(data)))
    server.on('data', (data) => ((traffic.out += data.length), client.write(data)))
    for (const [a, b] of [[client, server], [server, client]]) {
      a.on('close', () => b.destroy())
      a.on('error', () => b.destroy())
    }
  })
  .listen(PROXY, '127.0.0.1')

const app = spawn(process.execPath, ['--import', `data:text/javascript,${encodeURIComponent(
  // O gasto de processador do próprio servidor, a pedido.
  `process.on('message',()=>process.send(process.cpuUsage()))`,
)}`, 'node_modules/next/dist/bin/next', 'start', '-p', String(PORT)], {
  stdio: ['ignore', 'ignore', 'inherit', 'ipc'],
  env: {
    ...process.env,
    NODE_ENV: 'production',
    APP_URL: `http://localhost:${PORT}`,
    DATABASE_URL: url(PROXY),
    BETTER_AUTH_SECRET: SECRET,
    TMDB_API_TOKEN: '',
    ABLY_API_KEY: '',
    VAPID_PRIVATE_KEY: '',
    SCHEDULER_URL: '',
    SCHEDULER_SECRET: '',
    RESEND_API_KEY: '',
    EMAIL_TRANSPORT: '',
  },
})
const cpu = () =>
  new Promise((resolve) => {
    app.once('message', ({ user, system }) => resolve((user + system) / 1000))
    app.send('cpu')
  })
const origin = `http://localhost:${PORT}`
for (let i = 0; i < 100; i++) {
  if (await fetch(`${origin}/api/health`).then((r) => r.ok, () => false)) break
  await new Promise((resolve) => setTimeout(resolve, 200))
}

const orbits = (await db.query(`SELECT orbit_id, user_id FROM orbit_member ORDER BY orbit_id, slot`)).rows
const items = (await db.query('SELECT id FROM item')).rows.map(({ id }) => id)
const cookieOf = (user) => {
  const token = user.replace('u', 'token')
  const signature = createHmac('sha256', SECRET).update(token).digest('base64')
  return `orbitu.session_token=${encodeURIComponent(`${token}.${signature}`)}`
}
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** Uma visita: abre a órbita, vota em dez, vê Nossos, conversa e lê a resposta. 20 pedidos. */
async function visit({ orbit_id: id, user_id }, { think, times, codes }) {
  const cookie = cookieOf(user_id)
  const ask = async (kind, path, body) => {
    const start = performance.now()
    const response = await fetch(origin + path, {
      redirect: 'manual',
      method: body ? 'POST' : 'GET',
      headers: { cookie, origin, 'content-type': 'application/json' },
      body: body && JSON.stringify(body),
    })
    await response.arrayBuffer()
    ;(times[kind] ??= []).push(performance.now() - start)
    codes[`${kind} ${response.status}`] = (codes[`${kind} ${response.status}`] ?? 0) + 1
    if (think) await pause(think * (0.5 + Math.random()))
  }
  const api = `/api/orbits/${id}`
  await ask('tela', '/orbitas')
  await ask('tela', `/orbitas/${id}`)
  await ask('tela', `/orbitas/${id}/descobrir`)
  for (let i = 0; i < 10; i++)
    await ask('voto', `${api}/votes`, {
      itemId: items[Math.floor(Math.random() * items.length)],
      value: ['LIKE', 'DISLIKE', 'MAYBE'][i % 3],
      endMatch: true,
      endPlan: true,
    })
  await ask('tela', `/orbitas/${id}/nossos`)
  await ask('tela', `/orbitas/${id}/chat`)
  for (let i = 0; i < 3; i++)
    await ask('mensagem', `${api}/messages`, { clientId: randomUUID(), text: 'Vamos ver esse hoje?' })
  await ask('leitura', `${api}/messages`)
  await ask('leitura', `${api}/unread`)
}
const at = (list, q) => Math.round(list.sort((a, b) => a - b)[Math.floor(list.length * q)])
const show = ({ times, codes }) => {
  console.table(Object.fromEntries(Object.entries(times).map(([kind, list]) =>
    [kind, { pedidos: list.length, 'p50 ms': at(list, 0.5), 'p95 ms': at(list, 0.95), 'pior ms': at(list, 0.9999) }])))
  console.log(codes)
}
const fresh = () => ({ times: {}, codes: {} })

try {
  // --- o que uma visita gasta, sem pressa e uma de cada vez
  for (const person of orbits.slice(0, 5)) await visit(person, { think: 0, ...fresh() })
  const [out, spent, N] = [traffic.out, await cpu(), 20]
  const calm = fresh()
  for (const person of orbits.slice(10, 10 + N)) await visit(person, { think: 0, ...calm })
  console.log(`Por visita: ${Math.round((traffic.out - out) / N / 1024)} KB saem do banco, ` +
    `${Math.round(((await cpu()) - spent) / N)} ms de processador`)
  show(calm)
  // --- os pedidos que um navegador de verdade faz na mesma visita, com o cache vazio e depois
  const browser = await chromium.launch()
  const context = await browser.newContext()
  const [person] = orbits.slice(40)
  const [name, value] = cookieOf(person.user_id).split('=')
  await context.addCookies([{ name, value, url: origin }])
  await context.route('https://image.tmdb.org/**', (route) => route.abort())
  const page = await context.newPage()
  const seen = {}
  page.on('response', (response) => {
    const { origin: from, pathname, searchParams } = new URL(response.url())
    // Os arquivos do build ficam na CDN e no cache do navegador.
    if (from !== origin || pathname.startsWith('/_next/static/')) return
    const kind = response.request().headers()['next-router-prefetch']
      ? 'adiantado'
      : searchParams.has('_rsc')
        ? 'troca de tela'
        : pathname.startsWith('/api/')
          ? 'api'
          : /\.\w+$|icon|manifest/.test(pathname)
            ? 'arquivo'
            : 'tela'
    seen[kind] = (seen[kind] ?? 0) + 1
    if (process.env.DETALHE) console.log(kind, pathname.replace(/[0-9a-f-]{36}/g, 'id'))
  })
  for (const label of ['primeira visita', 'visita seguinte']) {
    for (const kind in seen) delete seen[kind]
    const [out, spent] = [traffic.out, await cpu()]
    await page.goto(`${origin}/orbitas`, { waitUntil: 'networkidle' })
    await page.locator(`a[href="/orbitas/${person.orbit_id}"]`).first().click()
    for (const area of ['Descobrir', 'Nossos', 'Chat']) {
      await page.waitForLoadState('networkidle')
      await page.getByRole('link', { name: new RegExp(`^${area}`) }).first().click()
      await page.waitForURL(new RegExp(area === 'Descobrir' ? 'descobrir' : area.toLowerCase()))
      if (area === 'Descobrir')
        for (let i = 0; i < 10; i++) {
          await page.getByRole('button', { name: 'Talvez', exact: true }).click()
          await page.waitForTimeout(400)
        }
    }
    await page.waitForLoadState('networkidle')
    console.log(`Navegador, ${label}: ${Object.values(seen).reduce((a, b) => a + b)} pedidos ao servidor, ` +
      `${Math.round((traffic.out - out) / 1024)} KB do banco, ${Math.round((await cpu()) - spent)} ms`, seen)
  }
  await browser.close()
  // --- duplas ao mesmo tempo, os dois de cada uma, com um toque por segundo cada
  for (const pairs of LEVELS) {
    const [crowd, before, start] = [fresh(), await cpu(), performance.now()]
    await Promise.all(orbits.slice(100, 100 + pairs * 2).map(async (person) => {
      await pause(Math.random() * 1000)
      await visit(person, { think: 1000, ...crowd })
    }))
    const seconds = (performance.now() - start) / 1000
    console.log(`\n${pairs} duplas ao mesmo tempo (${Math.round(seconds)} s, servidor em ` +
      `${Math.round(((await cpu()) - before) / seconds / 10)}% de um núcleo)`)
    show(crowd)
  }
} finally {
  app.kill()
  proxy.close()
  await db.end()
  setTimeout(() => process.exit(), 500)
}
