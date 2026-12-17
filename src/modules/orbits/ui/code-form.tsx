'use client'

import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { Button } from '@/ui/button'
import { callApi } from '@/ui/client-api'
import { Failure } from '@/ui/failure'
import { TextField } from '@/ui/fields'
import { useForm } from '@/ui/use-form'
import { codeSchema } from '../rules'

export function CodeForm() {
  const t = useTranslations('orbits.code')
  const router = useRouter()
  const { busy, failure, invalid, formProps } = useForm({ code: codeSchema }, async (values) => {
    const { code } = await callApi('/invites/open', values)
    if (code) return code
    router.push('/convite/aceitar')
  })
  return (
    <form className="grid max-w-md gap-5" {...formProps}>
      <TextField
        name="code"
        label={t('label')}
        hint={t('hint')}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        error={invalid.includes('code') ? t('error') : undefined}
      />
      <Failure code={failure} />
      <Button type="submit" variant="primary" busy={busy}>
        {busy ? t('busy') : t('submit')}
      </Button>
    </form>
  )
}
