'use client'

import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { z } from 'zod'
import { CodeField } from '@/modules/identity/ui/form-parts'
import { Button } from '@/ui/button'
import { callApi } from '@/ui/client-api'
import { Failure } from '@/ui/failure'
import { useForm } from '@/ui/use-form'

const code = z
  .string()
  .transform((value) => value.replace(/\s/g, ''))
  .pipe(z.string().regex(/^\d{6}$/))

/** O código do autenticador abre o painel nesta sessão. Os códigos de backup não servem aqui. */
export function EntryForm() {
  const t = useTranslations('staff.entry')
  const router = useRouter()
  const { busy, failure, invalid, formProps } = useForm({ code }, async (values) => {
    const result = await callApi('/admin/enter', values)
    if (!result.code) router.refresh()
    return result.code
  })
  return (
    <section className="grid max-w-md gap-5">
      <h1 className="text-(length:--text-heading)">{t('title')}</h1>
      <p>{t('body')}</p>
      <form className="grid gap-5" {...formProps}>
        <CodeField invalid={invalid} />
        <Failure code={failure} />
        <Button type="submit" variant="primary" busy={busy}>
          {busy ? t('busy') : t('submit')}
        </Button>
      </form>
    </section>
  )
}
