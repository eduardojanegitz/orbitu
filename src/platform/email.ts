import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { readEnv } from './env'
import { daily, EVERYONE, readLimit, tryLimit } from './limits'
import { countUsage } from './usage'

export type Email = { to: string; subject: string; text: string; html: string }

const quota = () => daily('email-day', readEnv().EMAIL_DAILY_MAX)

/** Todos os e-mails do dia, contados antes do envio. */
export const emailsToday = () => readLimit(quota(), EVERYONE)

/**
 * Links param em 80% da cota: o resto fica para avisos de segurança. A Resend recusa o que passa do
 * limite, sem fila, então quem pede um link precisa saber antes (ADR 0046).
 */
export const hasLinkQuota = async () => (await emailsToday()) < readEnv().EMAIL_DAILY_MAX * 0.8

export async function sendEmail(email: Email) {
  await tryLimit(quota(), EVERYONE)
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
    body: JSON.stringify({
      from: env.EMAIL_FROM,
      ...(env.EMAIL_REPLY_TO && { reply_to: env.EMAIL_REPLY_TO }),
      ...email,
    }),
    signal: AbortSignal.timeout(10_000),
  })
  // O corpo da resposta pode repetir o destinatário: só o status segue adiante.
  if (!response.ok) throw Object.assign(new Error('E-mail recusado'), { code: response.status })
}
