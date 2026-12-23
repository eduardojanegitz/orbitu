'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Button } from '@/ui/button'
import { useToast } from '@/ui/feedback'
import { callApi } from '@/ui/client-api'
import { Failure } from '@/ui/failure'
import { PasswordField } from './form-parts'
import { useForm } from './use-form'
import { buttonClass } from '@/ui/button'

export function PasswordSection({ hasPassword }: { hasPassword: boolean }) {
  const t = useTranslations('security.password')
  const [open, setOpen] = useState(false)
  if (!hasPassword)
    return (
      <>
        <p>{t('none')}</p>
        <Link className={buttonClass()} href="/recuperar-senha">
          {t('create')}
        </Link>
      </>
    )
  return (
    <>
      <p>{t('body')}</p>
      {open ? (
        <ChangePasswordForm onClose={() => setOpen(false)} />
      ) : (
        <Button onClick={() => setOpen(true)}>{t('change')}</Button>
      )}
    </>
  )
}

function ChangePasswordForm({ onClose }: { onClose: () => void }) {
  const t = useTranslations('security.password')
  const toast = useToast()
  const router = useRouter()
  const { busy, failure, invalid, formProps } = useForm(
    ['password', 'newPassword'],
    async ({ password, newPassword }) => {
      const { code } = await callApi('/auth/change-password', {
        currentPassword: password,
        newPassword,
      })
      if (code) return code
      toast(t('done'))
      onClose()
      router.refresh()
    },
  )
  return (
    <form className="grid w-full max-w-md gap-5" {...formProps}>
      <PasswordField invalid={invalid} label="currentPassword" />
      <PasswordField invalid={invalid} name="newPassword" />
      <Failure code={failure} />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="primary" busy={busy}>
          {busy ? t('busy') : t('submit')}
        </Button>
        <Button variant="quiet" onClick={onClose}>
          {t('cancel')}
        </Button>
      </div>
    </form>
  )
}
