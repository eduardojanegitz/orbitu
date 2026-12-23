import { useTranslations } from 'next-intl'
import type { Tag } from '@/modules/catalog/tags'
import { AddressFilter } from '@/ui/address-filter'
import type { Filter } from '../filter'

type UniverseFilterProps = {
  path: string
  seasons: number[]
  tags: Tag[]
  filter: Filter
  /** Ao lado do seletor de universo: as opções dizem "Temporada 2", e o rótulo fica oculto. */
  compact?: boolean
}

/** Temporada ou gênero, conforme o universo. Sem nenhum dos dois, não aparece. */
export function UniverseFilter({ path, seasons, tags, filter, compact }: UniverseFilterProps) {
  const t = useTranslations('discover')
  if (tags.length)
    return (
      <AddressFilter
        label={t('genre')}
        path={path}
        param="filtro"
        value={filter.tag ?? ''}
        hideLabel={compact}
        options={[
          { value: '', label: t(compact ? 'everyGenre' : 'allGenres') },
          ...tags
            .map((tag) => ({ value: tag as string, label: t(`tags.${tag}`) }))
            .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR')),
        ]}
      />
    )
  if (!seasons.length) return null
  return (
    <AddressFilter
      label={t('season')}
      path={path}
      param="temporada"
      value={String(filter.season ?? '')}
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
