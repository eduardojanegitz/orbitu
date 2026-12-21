'use client'

import { useRouter } from 'next/navigation'
import { useOptimistic, useTransition } from 'react'
import { SelectField } from './fields'

type AddressFilterProps = {
  label: string
  path: string
  param: string
  value: string
  options: readonly { value: string; label: string }[]
  /** Só quando cada opção já diz o que é, como "Temporada 2". */
  hideLabel?: boolean
}

/** Fica no endereço, para o botão voltar e recarregar manterem a escolha. Vazio: sem filtro. */
export function AddressFilter({
  label,
  path,
  param,
  value,
  options,
  hideLabel,
}: AddressFilterProps) {
  const router = useRouter()
  const [pending, start] = useTransition()
  // A escolha aparece na hora, antes de a lista chegar.
  const [shown, show] = useOptimistic(value)
  return (
    <SelectField
      label={label}
      hideLabel={hideLabel}
      value={shown}
      busy={pending}
      onChange={({ target }) =>
        start(() => {
          show(target.value)
          router.replace(target.value ? `${path}?${param}=${target.value}` : path, {
            scroll: false,
          })
        })
      }
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </SelectField>
  )
}
