import { z } from 'zod'
import { useForm as useFields } from '@/ui/use-form'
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

/** Formulário com os campos da conta, na ordem em que aparecem na tela. */
export function useForm<F extends Field>(
  fields: readonly F[],
  submit: (values: Record<F, string>) => Promise<string | undefined>,
) {
  const schemas = Object.fromEntries(fields.map((field) => [field, FIELDS[field]]))
  return useFields(schemas as Record<F, (typeof FIELDS)[F]>, submit)
}
