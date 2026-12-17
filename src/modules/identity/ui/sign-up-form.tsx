'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { Button } from '@/ui/button'
import { LetterInOrbit } from '@/ui/illustrations'
import { callApi } from '@/ui/client-api'
import { Failure } from '@/ui/failure'
import {
  AgreementFields,
  EmailField,
  EmailOffNotice,
  GoogleButton,
  NameField,
  PasswordField,
  ResendButton,
} from './form-parts'
import { Step } from '@/ui/step'
import { useForm } from './use-form'

export function SignUpForm({ google, email: canSend }: { google: boolean; email: boolean }) {
  const t = useTranslations('account.signUp')
  const [sentTo, setSentTo] = useState<string>()
  const { busy, failure, invalid, formProps } = useForm(
    ['name', 'email', 'newPassword', 'age', 'terms'],
    async ({ name, email, newPassword }) => {
      const { code } = await callApi('/auth/sign-up/email', {
        name,
        email,
        password: newPassword,
        ageConfirmed: true,
        termsAccepted: true,
      })
      if (!code) setSentTo(email)
      return code
    },
  )

  if (sentTo)
    return (
      <Step key="sent" focus title={t('sentTitle')}>
        <LetterInOrbit className="w-44" />
        <p>{t('sentBody', { email: sentTo })}</p>
        <p className="text-muted">{t('sentHelp')}</p>
        <div className="flex flex-wrap items-center gap-3">
          <ResendButton email={sentTo} />
          <Button variant="quiet" onClick={() => setSentTo(undefined)}>
            {t('fix')}
          </Button>
        </div>
      </Step>
    )

  return (
    <Step title={t('title')}>
      {google && <GoogleButton />}
      {canSend ? (
        <form className="grid gap-5" {...formProps}>
          <NameField invalid={invalid} />
          <EmailField invalid={invalid} />
          <PasswordField invalid={invalid} name="newPassword" label="password" />
          <AgreementFields invalid={invalid} />
          <Failure code={failure} />
          <Button type="submit" variant="primary" busy={busy}>
            {busy ? t('busy') : t('submit')}
          </Button>
        </form>
      ) : (
        <EmailOffNotice />
      )}
      <Link className="justify-self-start py-3" href="/entrar">
        {t('haveAccount')}
      </Link>
    </Step>
  )
}
