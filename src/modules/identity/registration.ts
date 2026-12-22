import { getDb } from '@/platform/db'
import { HttpError } from '@/platform/http'
import { agreementNow, TERMS_VERSION } from './rules'

/** Não altera um cadastro já completo, para preservar o momento do primeiro aceite. */
export async function completeRegistration(userId: string, name: string) {
  await getDb().user.updateMany({
    where: { id: userId, termsAcceptedAt: null },
    data: { name, ...agreementNow() },
  })
}

/** Aceite da versão atual. Fica só o último: a versão e o momento. A idade não é pedida de novo. */
export async function acceptTerms(userId: string, version: string) {
  if (version !== TERMS_VERSION) throw new HttpError(409, 'TERMS_CHANGED')
  await getDb().user.updateMany({
    where: { id: userId, termsAcceptedAt: { not: null }, NOT: { termsVersion: TERMS_VERSION } },
    data: { termsAcceptedAt: new Date(), termsVersion: TERMS_VERSION },
  })
}
