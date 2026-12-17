import { getDb } from '@/platform/db'
import { agreementNow } from './rules'

/** Não altera um cadastro já completo, para preservar o momento do primeiro aceite. */
export async function completeRegistration(userId: string, name: string) {
  await getDb().user.updateMany({
    where: { id: userId, termsAcceptedAt: null },
    data: { name, ...agreementNow() },
  })
}
