import { execFile } from 'node:child_process'
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Client } from 'pg'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { getDb } from '@/platform/db'
import { linked, Member, people } from '../support/member'
import { backgroundDone } from '../support/background'
import { testEnv } from '../support/test-env'

const db = getDb()
const dir = mkdtempSync(join(tmpdir(), 'orbitu-ops-'))
const copies = join(dir, 'copias')
const restored = `orbitu_restore_${crypto.randomUUID().slice(0, 8)}`
const restoredUrl = testEnv.DATABASE_URL.replace(/[^/]+$/, restored)
const env = {
  OPS_ENV_FILE: join(dir, 'ausente'),
  BETA_DATABASE_URL_DIRECT: testEnv.DATABASE_URL,
  BACKUP_DIR: copies,
  BACKUP_PASSPHRASE: 'frase longa usada só nos testes',
  RESTORE_DATABASE_URL: restoredUrl,
}
const run = (script: string, args: string[], extra = {}) =>
  new Promise<{ code: number; text: string }>((resolve) =>
    execFile(
      process.execPath,
      [`scripts/ops/${script}.mjs`, ...args],
      { env: { ...process.env, ...env, ...extra } },
      (error, out, err) => resolve({ code: error ? 1 : 0, text: out + err }),
    ),
  )
const moderation = (...args: string[]) => run('moderation', args)

let lia: Member, teo: Member
const emailOf = async (who: Member) =>
  (await db.user.findUniqueOrThrow({ where: { id: who.id } })).email

beforeAll(async () => {
  ;[lia, teo] = (await people(2)) as [Member, Member]
  await linked(lia, teo)
  await db.$executeRawUnsafe(`CREATE DATABASE ${restored}`)
}, 60_000)
afterAll(async () => {
  rmSync(dir, { recursive: true, force: true })
  await db.$executeRawUnsafe(`DROP DATABASE IF EXISTS ${restored} WITH (FORCE)`)
  await db.$disconnect()
})

describe('cópia de segurança', () => {
  it('cria, apaga só as vencidas, confere e restaura, sempre criptografada', async () => {
    mkdirSync(copies)
    const old = 'orbitu-2026-01-01T00-00-00Z.backup'
    const foreign = 'fotos-da-viagem.zip'
    for (const name of [old, foreign]) {
      writeFileSync(join(copies, name), 'x')
      utimesSync(join(copies, name), new Date(0), new Date(0))
    }
    const created = await run('backup', ['create'])
    expect(created.text).toContain('Antigas apagadas: 1.')
    // O painel fica sabendo, só pela data.
    const mark = () => db.backupMark.findFirstOrThrow()
    const recent = Date.now() - 60_000
    expect((await mark()).createdAt!.getTime()).toBeGreaterThan(recent)
    const names = readdirSync(copies)
    expect(names).toContain(foreign)
    expect(names).not.toContain(old)
    const file = join(
      copies,
      names.find((name) => name.endsWith('.backup'))!,
    )
    const bytes = readFileSync(file)
    for (const secret of ['PGDMP', 'better', await emailOf(lia)])
      expect(bytes.includes(secret)).toBe(false)

    const verified = await run('backup', ['verify'])
    expect(verified.text).toMatch(/Restauração conferida/)
    expect(verified.text).toMatch(/^user [1-9]\d*$/m)
    expect((await mark()).verifiedAt!.getTime()).toBeGreaterThan(recent)

    expect((await run('backup', ['restore'])).text).toContain('Cópia restaurada')
    const copy = new Client({ connectionString: restoredUrl })
    await copy.connect()
    const { rows } = await copy.query('SELECT name FROM "user" WHERE id = $1', [lia.id])
    expect(rows).toHaveLength(1)
    // Sessão encerrada depois da cópia não pode voltar: ninguém volta já dentro.
    expect(await db.session.count()).toBeGreaterThan(0)
    const left = await copy.query(
      `SELECT (SELECT count(*) FROM session) + (SELECT count(*) FROM verification)
            + (SELECT count(*) FROM push_subscription) AS n`,
    )
    expect(Number(left.rows[0].n)).toBe(0)
    await copy.end()
    // Nunca por cima de um banco em uso.
    expect((await run('backup', ['restore'])).text).toContain('já tem tabelas')

    expect(
      (await run('backup', ['verify'], { BACKUP_PASSPHRASE: 'outra frase, também longa' })).text,
    ).toContain('a senha está errada')
    bytes[bytes.length - 1]! ^= 1
    writeFileSync(file, bytes)
    expect((await run('backup', ['verify'])).text).toContain('o arquivo foi alterado')
  }, 180_000)

  it('a rotina diária cria, confere só uma vez por semana e deixa uma linha sem dados', async () => {
    const place = { BACKUP_DIR: join(dir, 'rotina') }
    const log = () => readFileSync(join(place.BACKUP_DIR, 'orbitu-rotina.log'), 'utf8').trim()
    await db.backupMark.updateMany({ data: { verifiedAt: new Date(0) } })
    const first = await run('backup', ['daily'], place)
    expect(first.text).toContain('Restauração conferida')
    const second = await run('backup', ['daily'], place)
    expect(second.code).toBe(0)
    expect(second.text).not.toContain('Restauração conferida')
    const bad = 'postgresql://orbitu:senha-secreta@127.0.0.1:5433/nao_existe'
    const third = await run('backup', ['daily'], { ...place, BETA_DATABASE_URL_DIRECT: bad })
    expect(third.code).toBe(1)
    const lines = log().split('\n')
    expect(lines).toHaveLength(3)
    expect(lines[0]).toMatch(/cópia criada e conferida$/)
    expect(lines[1]).toMatch(/cópia criada$/)
    expect(lines[2]).toMatch(/falhou/)
    expect(log()).not.toContain('senha-secreta')
  }, 180_000)

  it('se o banco falhar, não apaga nada nem mostra o endereço', async () => {
    const before = readdirSync(copies)
    const { code, text } = await run('backup', ['create'], {
      BETA_DATABASE_URL_DIRECT: 'postgresql://orbitu:senha-secreta@127.0.0.1:5433/nao_existe',
    })
    expect(code).toBe(1)
    expect(text).not.toContain('senha-secreta')
    expect(readdirSync(copies)).toEqual(before)
  }, 60_000)
})

describe('atendimento manual', () => {
  const why = 'pedido feito por e-mail'
  // Só o que o atendimento manual registra: outros arquivos gravam no registro ao mesmo tempo.
  const lastEntry = () =>
    db.auditEntry.findFirst({ where: { actorId: null }, orderBy: { createdAt: 'desc' } })

  it('não lê denúncias: elas só se leem pelo painel, com motivo', async () => {
    const { code, text } = await moderation('reports')
    expect(code).toBe(1)
    expect(text).toContain('painel')
  })

  it('desbloqueia só com motivo e confirmação, no sentido pedido, e registra', async () => {
    await db.block.create({ data: { blockerId: lia.id, blockedId: teo.id } })
    const [from, to] = [await emailOf(lia), await emailOf(teo)]
    const left = () => db.block.count({ where: { blockerId: lia.id } })
    expect((await moderation('unblock', from, to, '--confirm')).code).toBe(1)
    expect((await moderation('unblock', to, from, why, '--confirm')).code).toBe(1)
    expect((await moderation('unblock', from, to, why)).text).toContain('Nada mudou')
    expect(await left()).toBe(1)
    expect((await moderation('unblock', from, to, why, '--confirm')).text).toContain('Desbloqueado')
    expect(await left()).toBe(0)
    expect(await lastEntry()).toMatchObject({
      actorId: null,
      action: 'block.remove',
      targetId: lia.id,
      detail: teo.id,
      reason: why,
    })
  })

  it('encerra as sessões de uma pessoa e de mais ninguém, e registra', async () => {
    const open = (who: Member) => db.session.count({ where: { userId: who.id } })
    await moderation('logout', await emailOf(teo), why)
    expect(await open(teo)).toBe(1)
    await moderation('logout', await emailOf(teo), why, '--confirm')
    expect([await open(teo), await open(lia)]).toEqual([0, 1])
    expect(await lastEntry()).toMatchObject({ action: 'account.logout', targetId: teo.id })
  })
})

describe('papéis pelo terminal', () => {
  it('dá e tira só com confirmação e motivo, e registra sem autor', async () => {
    const staff = (...args: string[]) => run('staff', args)
    const roles = () => db.staffRole.count({ where: { userId: lia.id } })
    const email = await emailOf(lia)
    expect((await staff('grant', email, 'ADMINISTRATION')).code).toBe(1)
    expect((await staff('grant', email, 'DONO', 'motivo bem explicado')).code).toBe(1)
    const dry = await staff('grant', email, 'ADMINISTRATION', 'primeiro administrador')
    expect(dry.text).toContain('Nada mudou')
    expect(await roles()).toBe(0)
    await staff('grant', email, 'ADMINISTRATION', 'primeiro administrador', '--confirm')
    expect(await roles()).toBe(1)
    expect((await staff('list')).text).toContain('ADMINISTRATION (segundo fator desligado')
    await staff('revoke', email, 'ADMINISTRATION', 'teste terminado', '--confirm')
    expect(await roles()).toBe(0)
    const entries = await db.auditEntry.findMany({
      where: { targetId: lia.id, action: { startsWith: 'role.' } },
      orderBy: { createdAt: 'asc' },
    })
    expect(entries.map(({ actorId, action, reason }) => [actorId, action, reason])).toEqual([
      [null, 'role.grant', 'primeiro administrador'],
      [null, 'role.revoke', 'teste terminado'],
    ])
  })

  it('link de senha: só para quem tem papel, só no terminal, uma vez', async () => {
    const staff = (...args: string[]) => run('staff', args)
    const email = await emailOf(lia)
    // Como quem entra só com Google: sem senha.
    await db.account.deleteMany({ where: { userId: lia.id, providerId: 'credential' } })
    const why = 'entrar no painel do teste'
    expect((await staff('password-link', email, why, '--confirm')).code).toBe(1)
    await staff('grant', email, 'ADMINISTRATION', 'primeiro administrador', '--confirm')
    expect((await staff('password-link', email)).code).toBe(1)
    const dry = await staff('password-link', email, why)
    expect(dry.text).toContain('Nada mudou')
    expect(dry.text).not.toMatch(/token=/)
    const { text } = await staff('password-link', email, why, '--confirm')
    const token = text.match(/redefinir-senha#token=([A-Za-z0-9]{24})/)![1]!
    // O banco guarda só o resumo do código.
    expect(await db.verification.count({ where: { identifier: { contains: token } } })).toBe(0)

    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const PASS = 'senha nova criada pelo link'
    expect((await lia.auth('/reset-password', { token, newPassword: PASS })).status).toBe(200)
    expect((await lia.auth('/reset-password', { token, newPassword: PASS })).status).toBe(400)
    expect((await lia.signIn(PASS)).status).toBe(200)
    await backgroundDone()
    log.mockRestore()
    expect(
      await db.auditEntry.findFirst({
        where: { targetId: lia.id, action: 'account.password-link' },
      }),
    ).toMatchObject({ actorId: null, reason: why })
    await staff('revoke', email, 'ADMINISTRATION', 'teste terminado', '--confirm')
  })
})
