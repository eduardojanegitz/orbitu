'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { forgetDevice } from '@/modules/notifications/ui/device'
import { Button, buttonClass } from '@/ui/button'
import { callApi, goTo } from '@/ui/client-api'
import { Failure } from '@/ui/failure'
import { PasswordField } from './form-parts'
import { useForm } from './use-form'

const remove = async (body: object) => {
  const { code } = await callApi('/account/delete', body)
  if (code) return code
  await forgetDevice()
  // Página nova por completo: nada da conta fica em memória.
  return goTo('/conta-excluida')
}

export function DeleteAccountForm({
  hasPassword,
  recent,
}: {
  hasPassword: boolean
  recent: boolean
}) {
  if (hasPassword) return <WithPassword />
  return recent ? <AfterGoogle /> : <GoogleAgain />
}

function Actions({ busy }: { busy: boolean }) {
  const t = useTranslations('deleteAccount')
  return (
    <div className="flex flex-wrap gap-3">
      <Link className={buttonClass('primary')} href="/voce/seguranca">
        {t('keep')}
      </Link>
      <Button type="submit" variant="danger" busy={busy}>
        {busy ? t('busy') : t('confirm')}
      </Button>
    </div>
  )
}

function WithPassword() {
  const t = useTranslations('deleteAccount')
  const { busy, failure, invalid, formProps } = useForm(['password'], remove)
  return (
    <form className="grid w-full max-w-md gap-5" {...formProps}>
      <p>{t('password')}</p>
      <PasswordField invalid={invalid} label="currentPassword" />
      <Failure code={failure} />
      <Actions busy={busy} />
    </form>
  )
}

function AfterGoogle() {
  const t = useTranslations('deleteAccount')
  const { busy, failure, formProps } = useForm([], () => remove({}))
  return (
    <form className="grid w-full max-w-md gap-5" {...formProps}>
      <p>{t('googleReady')}</p>
      <Failure code={failure} />
      <Actions busy={busy} />
    </form>
  )
}

function GoogleAgain() {
  const t = useTranslations('deleteAccount')
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string>()
  const start = async () => {
    setBusy(true)
    const { code, data } = await callApi('/auth/sign-in/social', {
      provider: 'google',
      callbackURL: '/voce/seguranca/excluir',
      errorCallbackURL: '/voce/seguranca/excluir',
    })
    if (!code) await goTo(String(data.url))
    setFailure(code)
    setBusy(false)
  }
  return (
    <div className="grid w-full max-w-md justify-items-start gap-5">
      <p>{t('google')}</p>
      <Failure code={failure} />
      <div className="flex flex-wrap gap-3">
        <Link className={buttonClass('primary')} href="/voce/seguranca">
          {t('keep')}
        </Link>
        <Button busy={busy} onClick={start}>
          {t('googleAgain')}
        </Button>
      </div>
    </div>
  )
}
