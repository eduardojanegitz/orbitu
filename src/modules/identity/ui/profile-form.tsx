'use client'

import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { z } from 'zod'
import { Avatar } from '@/ui/avatar'
import { AVATARS } from '@/ui/avatar-names'
import { Button } from '@/ui/button'
import { callApi } from '@/ui/client-api'
import { Failure } from '@/ui/failure'
import { useToast } from '@/ui/feedback'
import { TextField } from '@/ui/fields'
import { useForm } from '@/ui/use-form'
import { nameSchema } from '../rules'

const SCHEMAS = { name: nameSchema, avatar: z.enum(['', ...AVATARS]) }

export function ProfileForm({ name, avatar }: { name: string; avatar: string | null }) {
  const t = useTranslations('profile')
  const ta = useTranslations('account')
  const router = useRouter()
  const toast = useToast()
  const [draft, setDraft] = useState(name)
  const { busy, failure, invalid, formProps } = useForm(SCHEMAS, async (values) => {
    const { code } = await callApi('/account/profile', {
      name: values.name,
      avatar: values.avatar || null,
    })
    if (code) return code
    toast(t('saved'))
    router.refresh()
  })
  return (
    <form className="grid gap-6" {...formProps}>
      <fieldset>
        <legend className="mb-4 font-bold">{t('avatar')}</legend>
        <div className="grid grid-cols-3 gap-4 sm:grid-cols-5">
          {(['', ...AVATARS] as const).map((option) => (
            <label key={option} className="avatar-choice">
              <input
                type="radio"
                name="avatar"
                value={option}
                defaultChecked={option === (avatar ?? '')}
                aria-label={option ? t(`avatars.${option}`) : t('initial')}
              />
              <Avatar name={draft.trim()} avatar={option} className="text-3xl" />
            </label>
          ))}
        </div>
      </fieldset>
      <div onInput={(event) => setDraft((event.target as HTMLInputElement).value)}>
        <TextField
          name="name"
          label={ta('fields.name')}
          hint={ta('fields.nameHint')}
          autoComplete="name"
          defaultValue={name}
          error={invalid.includes('name') ? ta('invalid.name') : undefined}
        />
      </div>
      <Failure code={failure} />
      <Button type="submit" variant="primary" className="justify-self-start" busy={busy}>
        {busy ? t('busy') : t('submit')}
      </Button>
    </form>
  )
}
