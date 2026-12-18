import { useTranslations } from 'next-intl'
import { AddressFilter } from '@/ui/address-filter'

type SeasonFilterProps = { path: string; seasons: number[]; season?: number }

export function SeasonFilter({ path, seasons, season }: SeasonFilterProps) {
  const t = useTranslations('discover')
  return (
    <AddressFilter
      label={t('season')}
      path={path}
      param="temporada"
      value={String(season ?? '')}
      options={[
        { value: '', label: t('allSeasons') },
        ...seasons.map((number) => ({ value: String(number), label: String(number) })),
      ]}
    />
  )
}
