import { getDb } from '@/platform/db'
import { HttpError } from '@/platform/http'

/** Sem token nem IP: a tela só precisa reconhecer o aparelho. */
export const listSessions = (userId: string) =>
  getDb().session.findMany({
    where: { userId, expiresAt: { gt: new Date() } },
    select: { id: true, userAgent: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
  })

export async function endSession(userId: string, sessionId: string) {
  const { count } = await getDb().session.deleteMany({ where: { id: sessionId, userId } })
  if (count === 0) throw new HttpError(404, 'NOT_FOUND')
}

// A ordem importa: quase todo navegador também se apresenta como Chrome ou Safari.
const BROWSERS = [
  ['Edge', /Edg/],
  ['Opera', /OPR\//],
  ['Samsung Internet', /SamsungBrowser/],
  ['Firefox', /Firefox|FxiOS/],
  ['Chrome', /Chrome|CriOS/],
  ['Safari', /Safari/],
] as const
const SYSTEMS = [
  ['iPhone', /iPhone/],
  ['iPad', /iPad/],
  ['Android', /Android/],
  ['Windows', /Windows/],
  ['Mac', /Macintosh/],
  ['Linux', /Linux/],
] as const

export function describeDevice(userAgent: string | null) {
  const match = (list: readonly (readonly [string, RegExp])[]) =>
    list.find(([, pattern]) => pattern.test(userAgent ?? ''))?.[0]
  return { browser: match(BROWSERS), system: match(SYSTEMS) }
}
