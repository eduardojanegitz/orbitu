'use client'

import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { SelectField } from '@/ui/fields'

type SeasonFilterProps = { path: string; seasons: number[]; season?: number }

/** Fica no endereço, para o botão voltar e recarregar manterem a escolha. */
export function SeasonFilter({ path, seasons, season }: SeasonFilterProps) {
  const t = useTranslations('discover')
  const router = useRouter()
  return (
    <SelectField
      label={t('season')}
      value={season ?? ''}
      onChange={({ target }) =>
        router.replace(target.value ? `${path}?temporada=${target.value}` : path, { scroll: false })
      }
    >
      <option value="">{t('allSeasons')}</option>
      {seasons.map((number) => (
        <option key={number} value={number}>
          {number}
        </option>
      ))}
    </SelectField>
  )
}
