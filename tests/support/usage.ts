import type { UsageKind } from '@/platform/usage'
import { getDb } from '@/platform/db'

/** Contador de hoje. Outros arquivos rodam ao mesmo tempo: compare com "pelo menos". */
export async function usageToday(kind: UsageKind) {
  const [row] = await getDb().$queryRaw<{ count: number }[]>`
    SELECT coalesce(sum(count), 0)::int AS count FROM usage_count
    WHERE kind = ${kind}::usage_kind AND day = (now() AT TIME ZONE 'America/Sao_Paulo')::date`
  return row!.count
}
