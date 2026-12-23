'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { Button } from '@/ui/button'
import { LetterInOrbit } from '@/ui/illustrations'
import { callApi, goTo } from '@/ui/client-api'
import { Failure } from '@/ui/failure'
import { EmailField, GoogleButton, PasswordField, ResendButton } from './form-parts'
import { Step } from '@/ui/step'
import { TwoFactorStep } from './two-factor-step'
import { useForm } from './use-form'
import { buttonClass } from '@/ui/button'

export function SignInForm({ google, error }: { google: boolean; error?: string }) {
  const t = useTranslations('account.signIn')
  const [step, setStep] = useState<'password' | 'code' | 'unverified'>('password')
  const [email, setEmail] = useState('')
  const { busy, failure, invalid, formProps } = useForm(['email', 'password'], async (values) => {
    setEmail(values.email)
    const { code, data } = await callApi('/auth/sign-in/email', values)
    if (code === 'EMAIL_NOT_VERIFIED') setStep('unverified')
    else if (code) return code
    else if (data.twoFactorRedirect) setStep('code')
    else await goTo('/continuar')
  })

  if (step === 'code') return <TwoFactorStep onBack={() => setStep('password')} />
  if (step === 'unverified')
    return (
      <Step key="unverified" focus title={t('unverifiedTitle')}>
        <LetterInOrbit className="w-44" />
        <p>{t('unverifiedBody', { email })}</p>
        <div className="flex flex-wrap items-center gap-3">
          <ResendButton email={email} />
          <Button variant="quiet" onClick={() => setStep('password')}>
            {t('back')}
          </Button>
        </div>
      </Step>
    )

  return (
    <Step title={t('title')}>
      {google && <GoogleButton />}
      <form className="grid gap-5" {...formProps}>
        <EmailField invalid={invalid} defaultValue={email} />
        <PasswordField invalid={invalid} />
        <Failure code={failure ?? (busy ? undefined : error)} />
        <Button type="submit" variant="primary" busy={busy}>
          {busy ? t('busy') : t('submit')}
        </Button>
      </form>
      <nav className="flex flex-wrap gap-3">
        <Link className={buttonClass('quiet')} href="/recuperar-senha">
          {t('forgot')}
        </Link>
        <Link className={buttonClass()} href="/cadastro">
          {t('create')}
        </Link>
      </nav>
    </Step>
  )
}
