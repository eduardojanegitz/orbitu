'use client'

import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { z } from 'zod'
import { Button } from '@/ui/button'
import { callApi } from '@/ui/client-api'
import { Failure } from '@/ui/failure'
import { useToast } from '@/ui/feedback'
import { RadioGroup, SelectField, TextField } from '@/ui/fields'
import { useForm } from '@/ui/use-form'
import { REASON_MAX, ROLES } from '../rules'

const fields = {
  email: z.string().trim().pipe(z.email()),
  role: z.enum(ROLES),
  what: z.enum(['grant', 'revoke']),
  reason: z.string().trim().min(10).max(REASON_MAX),
}

export function RoleForm() {
  const t = useTranslations('staff')
  const toast = useToast()
  const router = useRouter()
  const { busy, failure, invalid, formProps } = useForm(fields, async (values) => {
    const { code } = await callApi('/admin/roles', {
      email: values.email,
      role: values.role,
      granted: values.what === 'grant',
      reason: values.reason,
    })
    if (code) return code
    toast(t('people.done'))
    router.refresh()
  })
  return (
    <form className="grid max-w-md gap-5" {...formProps}>
      <TextField
        name="email"
        type="email"
        autoComplete="off"
        label={t('people.email')}
        error={invalid.includes('email') ? t('people.invalidEmail') : undefined}
      />
      <SelectField name="role" label={t('people.role')} defaultValue="OPERATIONS">
        {ROLES.map((role) => (
          <option key={role} value={role}>
            {t(`roles.${role}`)}
          </option>
        ))}
      </SelectField>
      <RadioGroup
        name="what"
        label={t('people.what')}
        options={[
          { value: 'grant', label: t('people.grant') },
          { value: 'revoke', label: t('people.revoke') },
        ]}
        error={invalid.includes('what') ? t('people.chooseWhat') : undefined}
      />
      <TextField
        name="reason"
        multiline
        maxLength={REASON_MAX}
        label={t('people.reason')}
        hint={t('people.reasonHint')}
        error={invalid.includes('reason') ? t('people.invalidReason') : undefined}
      />
      <Failure code={failure} />
      <Button type="submit" variant="primary" busy={busy}>
        {busy ? t('people.busy') : t('people.submit')}
      </Button>
    </form>
  )
}
