'use client'

import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useState, type ReactNode } from 'react'
import { Button, buttonClass } from '@/ui/button'
import { useToast } from '@/ui/feedback'
import { QrCode } from '@/ui/qr-code'
import { callApi } from '@/ui/client-api'
import { Failure } from '@/ui/failure'
import { CodeField, PasswordField } from './form-parts'
import { useForm } from './use-form'

const PATHS = { enable: 'enable', newCodes: 'generate-backup-codes', disable: 'disable' } as const
type Action = keyof typeof PATHS
type Step =
  | { name: 'idle' }
  | { name: 'ask'; action: Action }
  | { name: 'scan'; uri: string; codes: string[] }
  | { name: 'codes'; codes: string[] }

type SectionProps = { enabled: boolean; hasPassword: boolean }

export function TwoFactorSection({ enabled, hasPassword }: SectionProps) {
  const t = useTranslations('security.twoFactor')
  const router = useRouter()
  const [step, setStep] = useState<Step>({ name: 'idle' })
  const idle = () => {
    setStep({ name: 'idle' })
    router.refresh()
  }

  if (!hasPassword)
    return (
      <p>
        {t('off')} {t('needsPassword')}
      </p>
    )
  if (step.name === 'codes') return <BackupCodes codes={step.codes} onDone={idle} />
  if (step.name === 'scan')
    return (
      <ScanStep
        uri={step.uri}
        onCancel={idle}
        onDone={() => setStep({ name: 'codes', codes: step.codes })}
      />
    )
  if (step.name === 'ask') {
    const { action } = step
    return (
      <PasswordStep
        action={action}
        onCancel={idle}
        onDone={(data) => {
          const codes = (data.backupCodes ?? []) as string[]
          if (action === 'enable') setStep({ name: 'scan', uri: String(data.totpURI), codes })
          else if (action === 'newCodes') setStep({ name: 'codes', codes })
          else idle()
        }}
      >
        {action === 'disable' && <p>{t('disableBody')}</p>}
        {action === 'newCodes' && <p>{t('newCodesBody')}</p>}
      </PasswordStep>
    )
  }
  const ask = (action: Action) => () => setStep({ name: 'ask', action })
  return (
    <>
      <p>{enabled ? t('on') : t('off')}</p>
      {enabled ? (
        <div className="flex flex-wrap gap-3">
          <Button onClick={ask('newCodes')}>{t('newCodes')}</Button>
          <Button variant="quiet" onClick={ask('disable')}>
            {t('disable')}
          </Button>
        </div>
      ) : (
        <Button onClick={ask('enable')}>{t('enable')}</Button>
      )}
    </>
  )
}

type PasswordStepProps = {
  action: Action
  children: ReactNode
  onCancel: () => void
  onDone: (data: Record<string, unknown>) => void
}

function PasswordStep({ action, children, onCancel, onDone }: PasswordStepProps) {
  const t = useTranslations('security')
  const { busy, failure, invalid, formProps } = useForm(['password'], async (values) => {
    const { code, data } = await callApi(`/auth/two-factor/${PATHS[action]}`, values)
    if (!code) onDone(data)
    return code
  })
  const submit = action === 'enable' ? 'continue' : action
  return (
    <form className="grid w-full max-w-md gap-5" {...formProps}>
      {children}
      <PasswordField invalid={invalid} label="currentPassword" />
      <Failure code={failure} />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant={action === 'disable' ? 'danger' : 'primary'} busy={busy}>
          {busy ? t('twoFactor.busy') : t(`twoFactor.${submit}`)}
        </Button>
        <Button variant="quiet" onClick={onCancel}>
          {t('password.cancel')}
        </Button>
      </div>
    </form>
  )
}

function ScanStep(props: { uri: string; onCancel: () => void; onDone: () => void }) {
  const t = useTranslations('security')
  const { busy, failure, invalid, formProps } = useForm(['code'], async (values) => {
    const { code } = await callApi('/auth/two-factor/verify-totp', values)
    if (!code) props.onDone()
    return code
  })
  const secret = new URL(props.uri).searchParams.get('secret') ?? ''
  return (
    <form className="grid w-full max-w-md gap-5" {...formProps}>
      <p>{t('twoFactor.scan')}</p>
      <QrCode value={props.uri} label={t('twoFactor.qr')} />
      <a className={`${buttonClass()} justify-self-start`} href={props.uri}>
        {t('twoFactor.open')}
      </a>
      <p>
        {t('twoFactor.manual')}
        <br />
        <b className="select-all">{secret.match(/.{1,4}/g)?.join(' ')}</b>
      </p>
      <CodeField invalid={invalid} />
      <Failure code={failure} />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="primary" busy={busy}>
          {busy ? t('twoFactor.busy') : t('twoFactor.confirm')}
        </Button>
        <Button variant="quiet" onClick={props.onCancel}>
          {t('password.cancel')}
        </Button>
      </div>
    </form>
  )
}

function BackupCodes({ codes, onDone }: { codes: string[]; onDone: () => void }) {
  const t = useTranslations('security.twoFactor')
  const toast = useToast()
  const copy = () =>
    navigator.clipboard.writeText(codes.join('\n')).then(
      () => toast(t('copied')),
      () => toast(t('copyFailed')),
    )
  return (
    <div className="grid w-full max-w-md gap-4">
      <h3>{t('codesTitle')}</h3>
      <p>{t('codesBody')}</p>
      <ul className="grid list-none grid-cols-2 gap-x-6 gap-y-1 p-0 font-bold select-all">
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-3">
        <Button onClick={copy}>{t('copy')}</Button>
        <Button variant="primary" onClick={onDone}>
          {t('saved')}
        </Button>
      </div>
    </div>
  )
}
