'use client'

import { useState, type FormEvent } from 'react'
import { z } from 'zod'
import { nameSchema, PASSWORD_MAX, PASSWORD_MIN } from '../rules'

const isChecked = z.literal('on')
const FIELDS = {
  name: nameSchema,
  email: z.string().trim().pipe(z.email()),
  password: z.string().min(1),
  newPassword: z.string().min(PASSWORD_MIN).max(PASSWORD_MAX),
  age: isChecked,
  terms: isChecked,
  code: z
    .string()
    .transform((code) => code.replace(/\s/g, ''))
    .pipe(z.string().regex(/^\d{6}$/)),
  backupCode: z.string().trim().toUpperCase().min(1),
}
export type Field = keyof typeof FIELDS
type Values<F extends Field> = Record<F, string>

/** Confere os campos, leva o foco ao primeiro erro e evita envio duplo. */
export function useForm<F extends Field>(
  fields: readonly F[],
  submit: (values: Values<F>) => Promise<string | undefined>,
) {
  const [invalid, setInvalid] = useState<readonly Field[]>([])
  const [failure, setFailure] = useState<string>()
  const [busy, setBusy] = useState(false)

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const data = new FormData(form)
    const values = {} as Values<F>
    const wrong = fields.filter((field) => {
      const result = FIELDS[field].safeParse(data.get(field) ?? '')
      if (result.success) values[field] = result.data
      return !result.success
    })
    setInvalid(wrong)
    setFailure(undefined)
    if (wrong.length > 0) {
      form.querySelector<HTMLInputElement>(`[name="${wrong[0]}"]`)?.focus()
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
        setInvalid((last) => (last.includes(name as Field) ? last.filter((f) => f !== name) : last))
      },
    } as const,
  }
}
