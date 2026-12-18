'use client'

import { useFormatter } from 'next-intl'
import { useSyncExternalStore } from 'react'

const never = () => () => {}
const ownZone = () => new Intl.DateTimeFormat().resolvedOptions().timeZone

/** O fuso do aparelho. No servidor, que não o conhece, é `null`. */
export const useTimeZone = () => useSyncExternalStore(never, ownZone, () => null)

/** "Horário Padrão de Brasília", como vale naquele dia. */
export function useZoneName(instant: Date) {
  const format = useFormatter()
  const timeZone = useTimeZone() ?? undefined
  return format
    .dateTime(instant, { day: 'numeric', timeZone, timeZoneName: 'long' })
    .replace(/^[\d\s,./]+/, '')
}

type PlanTimeProps = { startsAt: Date; /** Mostra o fuso. */ zone?: boolean }

/**
 * A hora do plano no fuso de quem olha. Até a tela ligar, vale Brasília, e o fuso aparece
 * escrito, para ninguém anotar a hora errada.
 */
export function PlanTime({ startsAt, zone }: PlanTimeProps) {
  const format = useFormatter()
  const timeZone = useTimeZone()
  const zoneName = useZoneName(startsAt)
  return (
    <time dateTime={startsAt.toISOString()}>
      {format.dateTime(startsAt, {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: timeZone ?? undefined,
      })}
      {(zone || !timeZone) && (
        <span className="block text-(length:--text-sm) font-normal">{zoneName}</span>
      )}
    </time>
  )
}
