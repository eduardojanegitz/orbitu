import type { UsageKind } from '@/generated/prisma/client'
import { getDb } from './db'
import { logError } from './log'

export type { UsageKind }

export const USAGE_DAYS = 90

/**
 * Soma ao contador do dia de São Paulo (ADR 0040). Só o tipo: nada de pessoa, órbita, aparelho ou
 * endereço. Nunca falha para quem chamou: um contador perdido não pode derrubar um envio.
 */
export async function countUsage(kind: UsageKind, amount = 1) {
  if (amount < 1) return
  try {
    await getDb().$executeRaw`
      INSERT INTO usage_count (day, kind, count)
      VALUES ((now() AT TIME ZONE 'America/Sao_Paulo')::date, ${kind}::usage_kind, ${amount})
      ON CONFLICT (day, kind) DO UPDATE SET count = usage_count.count + excluded.count`
  } catch (error) {
    logError('contador de uso falhou', error)
  }
}

/** Tarefa diária: o painel mostra no máximo 90 dias. */
export const purgeOldUsage = async () =>
  getDb().$executeRaw`
    DELETE FROM usage_count
    WHERE day < (now() AT TIME ZONE 'America/Sao_Paulo')::date - ${USAGE_DAYS}::int`
