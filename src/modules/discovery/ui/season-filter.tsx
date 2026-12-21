import { useTranslations } from 'next-intl'
import { AddressFilter } from '@/ui/address-filter'

type SeasonFilterProps = {
  path: string
  seasons: number[]
  season?: number
  /** Ao lado do seletor de universo: as opções dizem "Temporada 2", e o rótulo fica oculto. */
  compact?: boolean
}

export function SeasonFilter({ path, seasons, season, compact }: SeasonFilterProps) {
  const t = useTranslations('discover')
  return (
    <AddressFilter
      label={t('season')}
      path={path}
      param="temporada"
      value={String(season ?? '')}
      hideLabel={compact}
      options={[
        { value: '', label: t(compact ? 'everySeason' : 'allSeasons') },
        ...seasons.map((number) => ({
          value: String(number),
          label: compact ? t('seasonNumber', { season: number }) : String(number),
        })),
      ]}
    />
  )
}
