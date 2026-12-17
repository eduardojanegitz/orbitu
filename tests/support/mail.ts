import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Email } from '../../src/platform/email'
import { testEnv } from './test-env'

export function mailTo(address: string): Email[] {
  if (!existsSync(testEnv.MAIL_DIR)) return []
  return readdirSync(testEnv.MAIL_DIR)
    .sort()
    .map((file) => readFileSync(join(testEnv.MAIL_DIR, file), 'utf8'))
    .filter((content) => content.endsWith('}')) // ignora arquivo ainda sendo escrito
    .map((content) => JSON.parse(content) as Email)
    .filter((email) => email.to === address)
}

/** O envio acontece depois da resposta: espera até o assunto chegar. */
export async function waitForMail(address: string, subject: RegExp) {
  for (let attempt = 0; attempt < 100; attempt++) {
    const found = mailTo(address).findLast((email) => subject.test(email.subject))
    if (found) return found
    await new Promise((resolve) => setTimeout(resolve, 50))
  }
  throw new Error(`E-mail não chegou: ${subject}`)
}

export const linkIn = (email: Email) => email.text.match(/https?:\/\/\S+/)![0]
export const tokenIn = (email: Email) => linkIn(email).split('#token=')[1]!
