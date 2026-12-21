import { createTranslator } from 'next-intl'
import messages from '@/i18n/messages/pt-BR.json'
import { sendEmail } from '@/platform/email'
import { readEnv } from '@/platform/env'
import { consumeLimit } from '@/platform/limits'
import { logError } from '@/platform/log'

type Kind = keyof (typeof messages)['emails']

// Avisos de segurança têm cota própria: pedir links em excesso não pode silenciá-los.
const LINKS = { name: 'email-link', max: 5, windowSeconds: 3600 }
const NOTICES = { name: 'email-notice', max: 20, windowSeconds: 3600 }

const escape = (text: string) => text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`)

/**
 * Nenhum e-mail cita o nome: qualquer um pode cadastrar o endereço de outra pessoa
 * e usaria o campo para mandar o próprio texto com a nossa assinatura.
 * O token vai depois de "#", que não chega a servidores nem a logs.
 */
export async function sendAccountEmail(kind: Kind, to: string, path: string) {
  const notice = [
    'passwordChanged',
    'twoFactorOff',
    'deleted',
    'suspended',
    'reactivated',
  ].includes(kind)
  if (!(await consumeLimit(notice ? NOTICES : LINKS, to.toLowerCase())))
    return logError('limite de e-mails por destinatário atingido')
  const t = createTranslator({ locale: 'pt-BR', messages, namespace: 'emails' })
  const url = `${readEnv().APP_URL}${path}`
  const title = t(`${kind}.subject`)
  const body = t(`${kind}.body`)
  const action = t(`${kind}.action`)
  const footer = t(`${kind}.footer`)
  await sendEmail({
    to,
    subject: title,
    text: `${title}\n\n${body}\n\n${action}: ${url}\n\n${footer}\n\nOrbitu`,
    // Programas de e-mail não leem os tokens: as cores do tema Day vão fixas.
    html: `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#f8efdc;padding:32px 16px;font:17px/1.5 system-ui,sans-serif;color:#282139"><div style="max-width:480px;margin:0 auto;background:#fff9ec;border:3px solid #282139;border-radius:26px;padding:28px"><p style="margin:0 0 20px;font-weight:800">Orbitu</p><h1 style="font-size:26px;line-height:1.1;margin:0 0 12px">${escape(title)}</h1><p>${escape(body)}</p><p style="margin:24px 0"><a href="${escape(url)}" style="display:inline-block;background:#ff7656;color:#282139;font-weight:700;text-decoration:none;border:3px solid #282139;border-radius:999px;padding:12px 22px">${escape(action)}</a></p><p style="font-size:14px;color:#5e5573;margin:0">${escape(footer)}</p></div></body></html>`,
  })
}
