'use client'

import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { Button } from '@/ui/button'
import { callApi } from '@/ui/client-api'
import { Failure } from '@/ui/failure'
import { RadioGroup, TextField } from '@/ui/fields'
import { useForm } from '@/ui/use-form'
import { ORBIT_TYPES, orbitSchema } from '../rules'

export function NewOrbitForm() {
  const t = useTranslations('orbits')
  const router = useRouter()
  const { busy, failure, invalid, formProps } = useForm(orbitSchema.shape, async (values) => {
    const { code, data } = await callApi('/orbits', values)
    if (code) return code
    router.push(`/orbitas/${data.id}`)
  })
  return (
    <form className="grid max-w-md gap-6" {...formProps}>
      <RadioGroup
        name="type"
        label={t('new.type')}
        options={ORBIT_TYPES.map((value) => ({ value, label: t(`types.${value}`) }))}
        error={invalid.includes('type') ? t('new.typeError') : undefined}
      />
      <TextField
        name="nickname"
        label={t('new.nickname')}
        hint={t('new.nicknameHint')}
        autoComplete="off"
        error={invalid.includes('nickname') ? t('new.nicknameError') : undefined}
      />
      <Failure code={failure} />
      <Button type="submit" variant="primary" busy={busy}>
        {busy ? t('new.busy') : t('new.submit')}
      </Button>
    </form>
  )
}
