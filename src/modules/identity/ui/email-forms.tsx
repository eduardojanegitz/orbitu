'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { Button, buttonClass } from '@/ui/button'
import { LetterInOrbit } from '@/ui/illustrations'
import { callApi, goTo, tokenInAddress } from '@/ui/client-api'
import { Failure } from '@/ui/failure'
import {
  AgreementFields,
  EmailField,
  EmailUnavailable,
  NameField,
  PasswordField,
} from './form-parts'
import { Step } from '@/ui/step'
import { TwoFactorStep } from './two-factor-step'
import { useForm } from './use-form'
import { BackLink } from '@/ui/links'

export function ConfirmEmailForm() {
  const t = useTranslations('account.confirm')
  const [needsCode, setNeedsCode] = useState(false)
  const { busy, failure, invalid, formProps } = useForm(['password'], async ({ password }) => {
    const { code, data } = await callApi('/account/confirm-email', {
      token: tokenInAddress(),
      password,
    })
    if (code) return code
    if (!data.twoFactorRedirect) return goTo('/continuar?novo')
    setNeedsCode(true)
  })
  if (needsCode) return <TwoFactorStep onBack={() => void goTo('/entrar')} />
  return (
    <Step title={t('title')}>
      <p>{t('body')}</p>
      <form className="grid gap-5" {...formProps}>
        <PasswordField invalid={invalid} />
        <Failure code={failure === 'INVALID_EMAIL_OR_PASSWORD' ? 'INVALID_PASSWORD' : failure} />
        <Button type="submit" variant="primary" busy={busy}>
          {busy ? t('busy') : t('submit')}
        </Button>
      </form>
      <Link className={`${buttonClass('quiet')} justify-self-start`} href="/recuperar-senha">
        {t('notMine')}
      </Link>
    </Step>
  )
}

export function RecoverForm({ email: unavailable }: { email: 'off' | 'quota' | null }) {
  const t = useTranslations('account.recover')
  const [sentTo, setSentTo] = useState<string>()
  const { busy, failure, invalid, formProps } = useForm(['email'], async ({ email }) => {
    const { code } = await callApi('/auth/request-password-reset', { email })
    if (!code) setSentTo(email)
    return code
  })
  const back = <BackLink href="/entrar">{t('back')}</BackLink>
  if (sentTo)
    return (
      <Step key="sent" focus title={t('sentTitle')}>
        <LetterInOrbit className="w-44" />
        <p>{t('sentBody', { email: sentTo })}</p>
        {back}
      </Step>
    )
  return (
    <Step title={t('title')}>
      <p>{t('body')}</p>
      {!unavailable ? (
        <form className="grid gap-5" {...formProps}>
          <EmailField invalid={invalid} />
          <Failure code={failure} />
          <Button type="submit" variant="primary" busy={busy}>
            {busy ? t('busy') : t('submit')}
          </Button>
        </form>
      ) : (
        <EmailUnavailable reason={unavailable} />
      )}
      {back}
    </Step>
  )
}

export function ResetPasswordForm() {
  const t = useTranslations('account.reset')
  const [done, setDone] = useState(false)
  const { busy, failure, invalid, formProps } = useForm(
    ['newPassword'],
    async ({ newPassword }) => {
      const token = tokenInAddress()
      const { code } = token
        ? await callApi('/auth/reset-password', { token, newPassword })
        : { code: 'INVALID_TOKEN' }
      setDone(!code)
      return code
    },
  )
  if (done)
    return (
      <Step key="done" focus title={t('doneTitle')}>
        <p>{t('doneBody')}</p>
        <Link className={buttonClass('primary')} href="/entrar">
          {t('enter')}
        </Link>
      </Step>
    )
  return (
    <Step title={t('title')}>
      <p>{t('body')}</p>
      <form className="grid gap-5" {...formProps}>
        <PasswordField invalid={invalid} name="newPassword" />
        <Failure code={failure} />
        <Button type="submit" variant="primary" busy={busy}>
          {busy ? t('busy') : t('submit')}
        </Button>
      </form>
      {failure === 'INVALID_TOKEN' && (
        <Link className={`${buttonClass('quiet')} justify-self-start`} href="/recuperar-senha">
          {t('again')}
        </Link>
      )}
    </Step>
  )
}

export function CompleteRegistrationForm({ name }: { name: string }) {
  const t = useTranslations('account.complete')
  const { busy, failure, invalid, formProps } = useForm(
    ['name', 'age', 'terms'],
    async (values) => {
      const { code } = await callApi('/account/complete-registration', {
        name: values.name,
        ageConfirmed: true,
        termsAccepted: true,
      })
      return code ?? goTo('/continuar?novo')
    },
  )
  return (
    <Step title={t('title')}>
      <p>{t('body')}</p>
      <form className="grid gap-5" {...formProps}>
        <NameField invalid={invalid} defaultValue={name} />
        <AgreementFields invalid={invalid} />
        <Failure code={failure} />
        <Button type="submit" variant="primary" busy={busy}>
          {busy ? t('busy') : t('submit')}
        </Button>
      </form>
    </Step>
  )
}
