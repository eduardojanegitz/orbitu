import { exportConversations } from '@/modules/chat/export'
import { exportVotes } from '@/modules/discovery/votes'
import { exportDevices } from '@/modules/notifications/devices'
import { exportOrbitData, KEEP_ENDED_DAYS } from '@/modules/orbits/departure'
import { exportPlanet } from '@/modules/planet/planet'
import { exportStaff } from '@/modules/staff/access'
import { getDb } from '@/platform/db'
import { HttpError } from '@/platform/http'
import { consumeLimit } from '@/platform/limits'

const EXPORTS = { name: 'export', max: 10, windowSeconds: 60 * 60 }

/** O arquivo da pessoa. Sem senha, segredo do segundo fator, tokens nem nada da outra pessoa. */
export async function exportAccount(userId: string) {
  if (!(await consumeLimit(EXPORTS, userId))) throw new HttpError(429, 'TOO_MANY_ATTEMPTS')
  const account = await getDb().user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      name: true,
      email: true,
      emailVerified: true,
      avatar: true,
      theme: true,
      reduceMotion: true,
      hideSpoilers: true,
      sound: true,
      haptics: true,
      notifyMatches: true,
      notifyMessages: true,
      notifyReminders: true,
      twoFactorEnabled: true,
      createdAt: true,
      ageConfirmedAt: true,
      termsAcceptedAt: true,
      termsVersion: true,
      accounts: { select: { providerId: true, createdAt: true } },
      sessions: {
        where: { expiresAt: { gt: new Date() } },
        select: { createdAt: true, expiresAt: true, ipAddress: true, userAgent: true },
        orderBy: { createdAt: 'desc' },
      },
    },
  })
  const { accounts, sessions, ...profile } = account
  return {
    format: 'orbitu-export-1',
    exportedAt: new Date(),
    endedOrbitsKeptForDays: KEEP_ENDED_DAYS,
    account: {
      ...profile,
      signInMethods: accounts.map(({ providerId, createdAt }) => ({
        method: providerId === 'credential' ? 'password' : providerId,
        createdAt,
      })),
    },
    sessions,
    ...(await exportPlanet(userId)),
    ...(await exportOrbitData(userId)),
    ...(await exportVotes(userId)),
    ...(await exportConversations(userId)),
    ...(await exportDevices(userId)),
    ...(await exportStaff(userId)),
  }
}
