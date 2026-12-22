import { spotsTaken } from '@/modules/identity/entry'
import { getDb } from '@/platform/db'
import { emailsToday } from '@/platform/email'
import { readEnv } from '@/platform/env'
import { isPushOn } from '@/platform/push'
import { isRealtimeOn } from '@/platform/realtime'
import type { UsageKind } from '@/platform/usage'
import { hideSmall } from './metrics'

/**
 * Saúde das integrações e consumo dos planos gratuitos (ADR 0040), só com o que o app enxerga
 * sozinho. Envios bem-sucedidos ficam com "menos de 10"; falhas aparecem inteiras, porque não dizem
 * de quem eram e o operador precisa saber se houve uma.
 */
export const FREE = {
  /** Neon Free: 1 GB por projeto (ADR 0044). */
  databaseBytes: 1024 * 1024 * 1024,
  /** Ably Free: 6 milhões de mensagens por mês. */
  liveMonth: 6_000_000,
  /** Resend Free: 3.000 por mês. A cota diária é EMAIL_DAILY_MAX. */
  emailMonth: 3_000,
} as const
export const ALERT_PERCENT = 80
/** Cada aviso publicado chega às duas pessoas: o Ably conta até três mensagens. */
export const LIVE_FANOUT = 3
const LATE_MINUTES = 5
const DAY_MS = 24 * 3600_000
/** A cópia é diária; um dia com o computador desligado ainda não é alerta (ADR 0045). */
export const BACKUP_LATE_DAYS = 2
/** A conferência é semanal. */
export const VERIFY_LATE_DAYS = 14

export function backupState(
  mark: { createdAt: Date | null; verifiedAt: Date | null } | null,
  now = Date.now(),
): State {
  if (!mark?.createdAt) return 'off'
  const late = (at: Date | null, days: number) => !at || now - at.getTime() > days * DAY_MS
  return late(mark.createdAt, BACKUP_LATE_DAYS) || late(mark.verifiedAt, VERIFY_LATE_DAYS)
    ? 'alert'
    : 'ok'
}

export type State = 'ok' | 'alert' | 'off'

/** Em dezenas, para um número pequeno não virar "3 e-mails hoje". */
export const percentOf = (used: number, limit: number) =>
  Math.min(100, Math.floor((used / limit) * 10) * 10)

export async function getHealth() {
  const db = getDb()
  const env = readEnv()
  const [usage, lastFailures, size, syncs, late, backup, screens, emails, spots] =
    await Promise.all([
      db.$queryRaw<{ kind: UsageKind; week: number; month: number }[]>`
      WITH today AS (SELECT (now() AT TIME ZONE 'America/Sao_Paulo')::date AS day)
      SELECT kind,
             coalesce(sum(count) FILTER (WHERE u.day > t.day - 7), 0)::int AS week,
             coalesce(sum(count) FILTER (WHERE u.day >= date_trunc('month', t.day)), 0)::int AS month
      FROM usage_count u, today t
      GROUP BY kind`,
      db.$queryRaw<{ kind: UsageKind; day: Date }[]>`
      SELECT kind, max(day) AS day FROM usage_count
      WHERE count > 0
        AND kind IN ('PUSH_FAILED', 'EMAIL_FAILED', 'LIVE_FAILED', 'API_ERROR', 'LIMIT_REFUSED',
                     'REMINDER_FAILED')
      GROUP BY kind`,
      db.$queryRaw<{ bytes: bigint }[]>`SELECT pg_database_size(current_database()) AS bytes`,
      db.catalogSync.findMany({
        where: { finishedAt: { not: null }, universe: { source: 'TMDB' } },
        orderBy: { startedAt: 'desc' },
        take: 20,
        select: { status: true, startedAt: true, errorKind: true, errorCode: true },
      }),
      db.outboxEvent.count({
        where: {
          publishedAt: null,
          orbit: { status: 'ACTIVE' },
          createdAt: { lt: new Date(Date.now() - LATE_MINUTES * 60_000) },
        },
      }),
      db.backupMark.findFirst(),
      db.$queryRaw<
        {
          screen: string
          kind: string
          version: string
          count: number
          day: string
          total: number
        }[]
      >`
      SELECT screen, kind, version, sum(count)::int AS count, max(day)::text AS day,
             (sum(sum(count)) OVER ())::int AS total
      FROM screen_error
      WHERE day > (now() AT TIME ZONE 'America/Sao_Paulo')::date - 7
      GROUP BY screen, kind, version
      ORDER BY max(day) DESC, sum(count) DESC, screen, kind
      LIMIT 20`,
      emailsToday(),
      spotsTaken(),
    ])
  const sum = (kind: UsageKind, field: 'week' | 'month' = 'week') =>
    usage.find((row) => row.kind === kind)?.[field] ?? 0
  const lastFailure = (kind: UsageKind) =>
    lastFailures
      .find((row) => row.kind === kind)
      ?.day.toISOString()
      .slice(0, 10) ?? null
  const failing = (kind: UsageKind) => sum(kind) > 0
  const lastSync = syncs[0]
  const lastSyncFailure = syncs.find((sync) => sync.status === 'FAILED')

  const services = [
    {
      key: 'tmdb' as const,
      state: (!lastSync ? 'off' : lastSync.status === 'FAILED' ? 'alert' : 'ok') as State,
      sent: null,
      failed: null,
      lastAt: lastSync?.startedAt.toISOString() ?? null,
      lastFailure: lastSyncFailure
        ? {
            at: lastSyncFailure.startedAt.toISOString(),
            code: [lastSyncFailure.errorKind, lastSyncFailure.errorCode].filter(Boolean).join(' '),
          }
        : null,
      late: null,
    },
    {
      key: 'live' as const,
      state: (!isRealtimeOn()
        ? 'off'
        : late > 0 || failing('LIVE_FAILED')
          ? 'alert'
          : 'ok') as State,
      sent: hideSmall(sum('LIVE_SENT')),
      failed: sum('LIVE_FAILED'),
      lastAt: null,
      lastFailure: lastFailure('LIVE_FAILED') && { at: lastFailure('LIVE_FAILED')!, code: '' },
      late,
    },
    {
      key: 'push' as const,
      state: (!isPushOn() ? 'off' : failing('PUSH_FAILED') ? 'alert' : 'ok') as State,
      sent: hideSmall(sum('PUSH_SENT')),
      failed: sum('PUSH_FAILED'),
      lastAt: null,
      lastFailure: lastFailure('PUSH_FAILED') && { at: lastFailure('PUSH_FAILED')!, code: '' },
      late: null,
    },
    {
      key: 'email' as const,
      state: (!env.EMAIL_TRANSPORT ? 'off' : failing('EMAIL_FAILED') ? 'alert' : 'ok') as State,
      sent: hideSmall(sum('EMAIL_SENT')),
      failed: sum('EMAIL_FAILED'),
      lastAt: null,
      lastFailure: lastFailure('EMAIL_FAILED') && { at: lastFailure('EMAIL_FAILED')!, code: '' },
      late: null,
    },
    {
      key: 'reminders' as const,
      state: (!env.SCHEDULER_URL ? 'off' : failing('REMINDER_FAILED') ? 'alert' : 'ok') as State,
      sent: null,
      failed: env.SCHEDULER_URL ? sum('REMINDER_FAILED') : null,
      lastAt: null,
      lastFailure: lastFailure('REMINDER_FAILED') && {
        at: lastFailure('REMINDER_FAILED')!,
        code: '',
      },
      late: null,
    },
    {
      key: 'api' as const,
      state: (failing('API_ERROR') ? 'alert' : 'ok') as State,
      sent: null,
      failed: sum('API_ERROR'),
      lastAt: null,
      lastFailure: lastFailure('API_ERROR') && { at: lastFailure('API_ERROR')!, code: '' },
      late: null,
    },
    {
      key: 'screens' as const,
      state: (screens.length ? 'alert' : 'ok') as State,
      sent: null,
      failed: screens[0]?.total ?? 0,
      lastAt: null,
      lastFailure: screens[0] ? { at: screens[0].day, code: '' } : null,
      late: null,
    },
    {
      key: 'limits' as const,
      // Recusar é o limite funcionando: só avisa, nunca é alerta.
      state: 'ok' as State,
      sent: null,
      failed: sum('LIMIT_REFUSED'),
      lastAt: null,
      lastFailure: lastFailure('LIMIT_REFUSED') && { at: lastFailure('LIMIT_REFUSED')!, code: '' },
      late: null,
    },
  ]

  const bytes = Number(size[0]!.bytes)
  const meters = [
    {
      key: 'database' as const,
      percent: percentOf(bytes, FREE.databaseBytes),
      megabytes: Math.ceil(bytes / 1024 / 1024),
    },
    {
      key: 'live' as const,
      percent: percentOf(sum('LIVE_SENT', 'month') * LIVE_FANOUT, FREE.liveMonth),
      megabytes: null,
    },
    {
      key: 'emailDay' as const,
      percent: percentOf(emails, env.EMAIL_DAILY_MAX),
      megabytes: null,
    },
    {
      key: 'emailMonth' as const,
      percent: percentOf(sum('EMAIL_SENT', 'month'), FREE.emailMonth),
      megabytes: null,
    },
    {
      key: 'spots' as const,
      percent: percentOf(spots.taken, spots.total),
      megabytes: null,
    },
  ].map((meter) => ({ ...meter, alert: meter.percent >= ALERT_PERCENT }))

  return {
    services,
    meters,
    backup: {
      state: backupState(backup),
      createdAt: backup?.createdAt?.toISOString() ?? null,
      verifiedAt: backup?.verifiedAt?.toISOString() ?? null,
    },
    screens: screens.map(({ screen, kind, version, count, day }) => ({
      screen,
      kind,
      version,
      count,
      day,
    })),
  }
}
