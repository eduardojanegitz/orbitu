import { ACHIEVEMENTS, type AchievementKey } from '@/modules/planet/rules'
import { getDb } from '@/platform/db'

/**
 * Números do painel (ADR 0040). Só contagens de semanas fechadas, nunca a semana em andamento, para
 * ninguém achar um caso pela diferença entre dois totais. Nada sai de votos nem de favoritos.
 */
export const SMALL = 10
export const WEEKS = 8
export const METRICS = [
  'accounts',
  'orbitsCreated',
  'orbitsAccepted',
  'orbitsEnded',
  'matches',
  'messages',
  'universes',
  'reports',
] as const
export type Metric = (typeof METRICS)[number]

/** `null` é "menos de 10", zero incluído: "nenhum" também conta alguma coisa. */
export const hideSmall = (count: number) => (count < SMALL ? null : count)

/** Totais de agora, arredondados para a dezena. */
export const roughly = (count: number) => (count < SMALL ? null : Math.round(count / 10) * 10)

/** Contagens sem esconder nada. Só o painel as usa, depois de `hideSmall`; os testes conferem por elas. */
export async function countWeekly() {
  const db = getDb()
  const [weeks, counts, totals, achievements] = await Promise.all([
    db.$queryRaw<{ week: Date }[]>`
      WITH now_week AS (
        SELECT date_trunc('week', now() AT TIME ZONE 'America/Sao_Paulo') AS start
      )
      SELECT generate_series(
        start - make_interval(weeks => ${WEEKS}::int), start - interval '1 week', interval '1 week'
      )::date AS week
      FROM now_week`,
    db.$queryRaw<{ metric: Metric; week: Date; count: number }[]>`
      WITH now_week AS (
        SELECT date_trunc('week', now() AT TIME ZONE 'America/Sao_Paulo') AS start
      ),
      happened (metric, at) AS (
        SELECT 'accounts', created_at FROM "user"
        UNION ALL SELECT 'orbitsCreated', created_at FROM orbit
        UNION ALL SELECT 'orbitsAccepted', activated_at FROM orbit WHERE activated_at IS NOT NULL
        UNION ALL SELECT 'orbitsEnded', ended_at FROM orbit WHERE ended_at IS NOT NULL
        UNION ALL SELECT 'matches', activated_at FROM "match"
        UNION ALL SELECT 'messages', created_at FROM message WHERE kind = 'TEXT'
        UNION ALL SELECT 'universes', created_at FROM universe WHERE source = 'ORBIT'
        UNION ALL SELECT 'reports', created_at FROM report
      )
      SELECT metric, date_trunc('week', at AT TIME ZONE 'America/Sao_Paulo')::date AS week,
             count(*)::int AS count
      FROM happened, now_week
      WHERE at AT TIME ZONE 'America/Sao_Paulo' >= start - make_interval(weeks => ${WEEKS}::int)
        AND at AT TIME ZONE 'America/Sao_Paulo' < start
      GROUP BY 1, 2`,
    db.$queryRaw<{ accounts: number; orbits: number }[]>`
      SELECT (SELECT count(*) FROM "user" WHERE suspended_at IS NULL)::int AS accounts,
             (SELECT count(*) FROM orbit WHERE status = 'ACTIVE')::int AS orbits`,
    db.$queryRaw<{ key: string; count: number }[]>`
      SELECT key, count(*)::int AS count FROM achievement GROUP BY key`,
  ])
  const day = (date: Date) => date.toISOString().slice(0, 10)
  const found = new Map(counts.map(({ metric, week, count }) => [`${metric}:${day(week)}`, count]))
  const held = new Map(achievements.map(({ key, count }) => [key, count]))
  const list = weeks.map(({ week }) => day(week))
  return {
    weeks: list,
    rows: METRICS.map((metric) => ({
      metric,
      values: list.map((week) => found.get(`${metric}:${week}`) ?? 0),
    })),
    accounts: totals[0]!.accounts,
    orbits: totals[0]!.orbits,
    achievements: ACHIEVEMENTS.map((key: AchievementKey) => ({ key, holders: held.get(key) ?? 0 })),
  }
}

export async function getMetrics() {
  const raw = await countWeekly()
  return {
    weeks: raw.weeks,
    rows: raw.rows.map(({ metric, values }) => ({ metric, values: values.map(hideSmall) })),
    accounts: roughly(raw.accounts),
    orbits: roughly(raw.orbits),
    achievements: raw.achievements.map(({ key, holders }) => ({
      key,
      holders: hideSmall(holders),
    })),
  }
}
