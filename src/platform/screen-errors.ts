import { getDb } from './db'
import { isKind, OLD_VERSION, OTHER, SCREENS } from './screens'
import { VERSION } from './version'

const DAYS = 90

/**
 * Soma ao contador do dia. Tela desconhecida vira "outra" e versão que não é a do ar vira
 * "anterior": assim ninguém enche a tabela com valores inventados.
 */
export async function countScreenError(report: { kind: string; screen: string; version: string }) {
  const kind = isKind(report.kind) ? report.kind : 'Error'
  const screen = SCREENS.includes(report.screen) ? report.screen : OTHER
  const version = report.version === VERSION ? VERSION : OLD_VERSION
  await getDb().$executeRaw`
    INSERT INTO screen_error (day, kind, screen, version, count)
    VALUES ((now() AT TIME ZONE 'America/Sao_Paulo')::date, ${kind}, ${screen}, ${version}, 1)
    ON CONFLICT (day, kind, screen, version) DO UPDATE SET count = screen_error.count + 1`
}

/** Tarefa diária, com o mesmo prazo dos contadores de uso. */
export const purgeOldScreenErrors = async () =>
  getDb().$executeRaw`
    DELETE FROM screen_error
    WHERE day < (now() AT TIME ZONE 'America/Sao_Paulo')::date - ${DAYS}::int`
