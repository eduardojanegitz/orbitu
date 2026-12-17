'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useState, type ReactNode } from 'react'
import { Button } from '@/ui/button'
import { Notice } from '@/ui/feedback'
import { Checkbox, TextField } from '@/ui/fields'
import { callApi, goTo } from './api'
import type { Field } from './use-form'

export function useErrorText() {
  const t = useTranslations('account.errors')
  return (code: string) => t((t.has(code as 'UNEXPECTED') ? code : 'UNEXPECTED') as 'UNEXPECTED')
}

/** A região existe sempre, para o leitor de tela anunciar quando o erro aparece. */
export function Failure({ code }: { code?: string }) {
  const t = useTranslations('account')
  const errorText = useErrorText()
  return (
    <div role="alert" className="empty:absolute">
      {code && (
        <Notice tone="danger" title={t('errorTitle')}>
          {errorText(code)}
        </Notice>
      )}
    </div>
  )
}

type InputProps = { invalid: readonly Field[]; defaultValue?: string }

export function NameField({ invalid, defaultValue }: InputProps) {
  const t = useTranslations('account')
  return (
    <TextField
      name="name"
      label={t('fields.name')}
      hint={t('fields.nameHint')}
      autoComplete="name"
      defaultValue={defaultValue}
      error={invalid.includes('name') ? t('invalid.name') : undefined}
    />
  )
}

export function EmailField({ invalid, defaultValue }: InputProps) {
  const t = useTranslations('account')
  return (
    <TextField
      name="email"
      type="email"
      label={t('fields.email')}
      autoComplete="username"
      autoCapitalize="none"
      spellCheck={false}
      defaultValue={defaultValue}
      error={invalid.includes('email') ? t('invalid.email') : undefined}
    />
  )
}

export function PasswordField({
  invalid,
  name = 'password',
  label = name,
}: InputProps & {
  name?: 'password' | 'newPassword'
  label?: 'currentPassword' | 'password' | 'newPassword'
}) {
  const t = useTranslations('account')
  const [visible, setVisible] = useState(false)
  const isNew = name === 'newPassword'
  return (
    <TextField
      name={name}
      type={visible ? 'text' : 'password'}
      label={t(`fields.${label}`)}
      hint={isNew ? t('fields.passwordHint') : undefined}
      autoComplete={isNew ? 'new-password' : 'current-password'}
      autoCapitalize="none"
      spellCheck={false}
      error={invalid.includes(name) ? t(`invalid.${name}`) : undefined}
      action={
        <button
          type="button"
          className="-my-3 min-h-12 cursor-pointer px-1 underline underline-offset-4"
          aria-pressed={visible}
          aria-label={t('fields.showLabel', { field: t(`fields.${label}`).toLowerCase() })}
          onClick={() => setVisible(!visible)}
        >
          {visible ? t('fields.hide') : t('fields.show')}
        </button>
      }
    />
  )
}

export function CodeField({ invalid, backup = false }: InputProps & { backup?: boolean }) {
  const t = useTranslations('account')
  const name = backup ? 'backupCode' : 'code'
  return (
    <TextField
      key={name}
      name={name}
      label={t(`fields.${name}`)}
      inputMode={backup ? 'text' : 'numeric'}
      autoComplete={backup ? 'off' : 'one-time-code'}
      autoCapitalize="none"
      spellCheck={false}
      error={invalid.includes(name) ? t(`invalid.${name}`) : undefined}
    />
  )
}

export function AgreementFields({ invalid }: InputProps) {
  const t = useTranslations('account')
  const link = (text: ReactNode) => (
    <Link href="/privacidade" target="_blank">
      {text}
    </Link>
  )
  return (
    <div className="grid gap-2">
      <Checkbox name="age" error={invalid.includes('age') ? t('invalid.age') : undefined}>
        {t('fields.age')}
      </Checkbox>
      <Checkbox name="terms" error={invalid.includes('terms') ? t('invalid.terms') : undefined}>
        {t.rich('fields.terms', { link })}
      </Checkbox>
    </div>
  )
}

export function GoogleButton() {
  const t = useTranslations('account')
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string>()
  const start = async () => {
    setBusy(true)
    const { code, data } = await callApi('/auth/sign-in/social', {
      provider: 'google',
      callbackURL: '/voce',
      errorCallbackURL: '/entrar',
    })
    if (!code) await goTo(String(data.url))
    setFailure(code)
    setBusy(false)
  }
  return (
    <>
      <Failure code={failure} />
      <Button className="w-full" busy={busy} onClick={start}>
        {t('google')}
      </Button>
      <p className="flex items-center gap-4 text-muted before:h-[3px] before:flex-1 before:bg-under after:h-[3px] after:flex-1 after:bg-under">
        {t('or')}
      </p>
    </>
  )
}

export function EmailOffNotice() {
  const t = useTranslations('account.emailOff')
  return (
    <Notice tone="danger" title={t('title')}>
      {t('body')}
    </Notice>
  )
}

/** Reenvio com a mesma resposta, exista ou não um cadastro a confirmar. */
export function ResendButton({ email }: { email: string }) {
  const t = useTranslations('account.signUp')
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle')
  const [failure, setFailure] = useState<string>()
  const resend = async () => {
    setState('busy')
    const { code } = await callApi('/auth/send-verification-email', { email })
    setFailure(code)
    setState(code ? 'idle' : 'done')
  }
  return (
    <div className="relative grid justify-items-start gap-3">
      <Failure code={failure} />
      <p role="status" className="empty:absolute">
        {state === 'done' && t('resent')}
      </p>
      {state !== 'done' && (
        <Button busy={state === 'busy'} onClick={resend}>
          {state === 'busy' ? t('resending') : t('resend')}
        </Button>
      )}
    </div>
  )
}
