'use client'

import { useState, type FormEvent } from 'react'
import type { z } from 'zod'

type Schemas<F extends string> = Record<F, z.ZodType<string>>

/** Confere os campos, leva o foco ao primeiro erro e evita envio duplo. */
export function useForm<F extends string>(
  schemas: Schemas<F>,
  submit: (values: Record<F, string>) => Promise<string | undefined>,
) {
  const [invalid, setInvalid] = useState<readonly F[]>([])
  const [failure, setFailure] = useState<string>()
  const [busy, setBusy] = useState(false)

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const data = new FormData(form)
    const values = {} as Record<F, string>
    const wrong = (Object.keys(schemas) as F[]).filter((field) => {
      const result = schemas[field].safeParse(data.get(field) ?? '')
      if (result.success) values[field] = result.data
      return !result.success
    })
    setInvalid(wrong)
    setFailure(undefined)
    if (wrong.length > 0) {
      form.querySelector<HTMLElement>(`[name="${wrong[0]}"]`)?.focus()
      return
    }
    setBusy(true)
    setFailure(await submit(values))
    setBusy(false)
  }

  return {
    busy,
    failure,
    invalid,
    /** POST: se o JavaScript ainda não carregou, a senha não vai parar no endereço. */
    formProps: {
      method: 'post',
      noValidate: true,
      onSubmit,
      onChange: (event: FormEvent<HTMLFormElement>) => {
        const { name } = event.target as HTMLInputElement
        setInvalid((last) => (last.includes(name as F) ? last.filter((f) => f !== name) : last))
      },
    } as const,
  }
}
