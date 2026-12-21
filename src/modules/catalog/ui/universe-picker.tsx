'use client'

import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useOptimistic, useState, useTransition } from 'react'
import { callApi } from '@/ui/client-api'
import { Failure } from '@/ui/failure'
import { SelectField } from '@/ui/fields'
import type { UniverseChoice } from '../universes'

type UniversePickerProps = {
  orbitId: string
  path: string
  current: string
  choices: UniverseChoice[]
  /** No lugar do título, onde o nome do universo já diz o que se escolhe. */
  asTitle?: boolean
}

/**
 * Troca o universo da própria pessoa nesta órbita. Com um universo só, não aparece. Ao trocar,
 * volta para a tela sem filtro: a temporada de um universo não vale no outro.
 */
export function UniversePicker({ orbitId, path, current, choices, asTitle }: UniversePickerProps) {
  const t = useTranslations('discover')
  const router = useRouter()
  const [pending, start] = useTransition()
  const [shown, show] = useOptimistic(current)
  const [failure, setFailure] = useState<string>()
  if (choices.length < 2) return null
  const groups = Map.groupBy(choices, ({ category, own }) =>
    own ? t('ownUniverses') : (category ?? t('otherUniverses')),
  )
  return (
    // Um nome comprido de universo não pode alargar a tela: o seletor encolhe com a página.
    <div
      className={
        asTitle ? 'grid max-w-full min-w-0 gap-2 sm:w-64' : 'grid max-w-full min-w-0 gap-2'
      }
    >
      <SelectField
        label={t('universe')}
        hideLabel={asTitle}
        className={asTitle ? 'font-bold' : undefined}
        value={shown}
        busy={pending}
        onChange={({ target }) =>
          start(async () => {
            show(target.value)
            setFailure(undefined)
            const { code } = await callApi(`/orbits/${orbitId}/universe`, {
              universeId: target.value,
            })
            if (code) return setFailure(code)
            router.replace(path, { scroll: false })
            router.refresh()
          })
        }
      >
        {[...groups].map(([category, list]) => (
          <optgroup key={category} label={category}>
            {list.map((choice) => (
              <option key={choice.id} value={choice.id}>
                {choice.name}
              </option>
            ))}
          </optgroup>
        ))}
      </SelectField>
      <Failure code={failure} />
    </div>
  )
}
