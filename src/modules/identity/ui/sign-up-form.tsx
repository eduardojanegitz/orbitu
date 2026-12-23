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
  EmailUnavailable,
  GoogleButton,
  NameField,
  PasswordField,
  ResendButton,
} from './form-parts'
import { Step } from '@/ui/step'
import { useForm } from './use-form'
import { buttonClass } from '@/ui/button'

type Props = {
  google: boolean
  /** Sem vaga ou sem convite: nenhum caminho cria conta, então nenhum aparece. */
  closed: 'SIGNUP_INVITE_ONLY' | 'SIGNUP_FULL' | null
  email: 'off' | 'quota' | null
}

export function SignUpForm({ google, closed, email: unavailable }: Props) {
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

  const haveAccount = (
    <Link className={`${buttonClass('quiet')} justify-self-start`} href="/entrar">
      {t('haveAccount')}
    </Link>
  )

  if (closed)
    return (
      <Step title={t(`${closed}.title`)}>
        <LetterInOrbit className="w-44" />
        <p>{t(`${closed}.body`)}</p>
        <p className="text-muted">{t(`${closed}.help`)}</p>
        {haveAccount}
      </Step>
    )

  return (
    <Step title={t('title')}>
      {google && <GoogleButton />}
      {!unavailable ? (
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
        <EmailUnavailable reason={unavailable} />
      )}
      {haveAccount}
    </Step>
  )
}
