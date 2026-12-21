import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { readEnv } from './env'
import { countUsage } from './usage'

export type Email = { to: string; subject: string; text: string; html: string }

export async function sendEmail(email: Email) {
  try {
    await deliver(email)
  } catch (error) {
    await countUsage('EMAIL_FAILED')
    throw error
  }
  await countUsage('EMAIL_SENT')
}

async function deliver(email: Email) {
  const env = readEnv()
  if (env.EMAIL_TRANSPORT === 'capture') {
    await mkdir(env.MAIL_DIR, { recursive: true })
    const name = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.json`
    await writeFile(join(env.MAIL_DIR, name), JSON.stringify(email, null, 2))
    return
  }
  if (env.EMAIL_TRANSPORT !== 'resend') throw new Error('Envio de e-mail desligado')
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from: env.EMAIL_FROM, ...email }),
    signal: AbortSignal.timeout(10_000),
  })
  // O corpo da resposta pode repetir o destinatário: só o status segue adiante.
  if (!response.ok) throw Object.assign(new Error('E-mail recusado'), { code: response.status })
}
