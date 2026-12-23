import { useTranslations } from 'next-intl'
import { tagGroup, type Tag } from '@/modules/catalog/tags'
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

/** Temporada, gênero, destino ou jeito, conforme o universo. Sem nenhum dos dois, não aparece. */
export function UniverseFilter({ path, seasons, tags, filter, compact }: UniverseFilterProps) {
  const t = useTranslations('discover')
  if (tags.length) {
    const group = tagGroup(tags[0]!)
    return (
      <AddressFilter
        label={t('genre', { group })}
        path={path}
        param="filtro"
        value={filter.tag ?? ''}
        hideLabel={compact}
        options={[
          { value: '', label: compact ? t('everyGenre', { group }) : t('allGenres') },
          ...tags
            .map((tag) => ({ value: tag as string, label: t(`tags.${tag}`) }))
            .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR')),
        ]}
      />
    )
  }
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
