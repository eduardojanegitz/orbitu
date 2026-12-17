'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { Button } from '@/ui/button'
import { callApi, goTo } from '@/ui/client-api'
import { Failure } from '@/ui/failure'
import { CodeField } from './form-parts'
import { Step } from '@/ui/step'
import { useForm } from './use-form'

function CodeForm({ backup }: { backup: boolean }) {
  const t = useTranslations('account.signIn')
  const field = backup ? 'backupCode' : 'code'
  const { busy, failure, invalid, formProps } = useForm([field], async (values) => {
    const path = backup ? 'verify-backup-code' : 'verify-totp'
    const { code } = await callApi(`/auth/two-factor/${path}`, { code: values[field] })
    return code ?? goTo('/continuar')
  })
  return (
    <form className="grid gap-5" {...formProps}>
      <CodeField invalid={invalid} backup={backup} />
      <Failure code={failure} />
      <Button type="submit" variant="primary" busy={busy}>
        {busy ? t('busy') : t('submit')}
      </Button>
    </form>
  )
}

export function TwoFactorStep({ onBack }: { onBack: () => void }) {
  const t = useTranslations('account.signIn')
  const [backup, setBackup] = useState(false)
  return (
    <Step key="code" focus title={t('codeTitle')}>
      <p>{backup ? t('backupBody') : t('codeBody')}</p>
      <CodeForm key={String(backup)} backup={backup} />
      <div className="flex flex-wrap gap-3">
        <Button variant="quiet" onClick={() => setBackup(!backup)}>
          {backup ? t('useApp') : t('useBackup')}
        </Button>
        <Button variant="quiet" onClick={onBack}>
          {t('back')}
        </Button>
      </div>
    </Step>
  )
}
