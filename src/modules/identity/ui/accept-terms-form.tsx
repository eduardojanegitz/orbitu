'use client'

import { useTranslations } from 'next-intl'
import { Button } from '@/ui/button'
import { callApi, goTo } from '@/ui/client-api'
import { Failure } from '@/ui/failure'
import { Step } from '@/ui/step'
import { TermsField } from './form-parts'
import { useForm } from './use-form'

/** `version`: a do texto que esta tela oferece. O servidor recusa se já houver outra. */
export function AcceptTermsForm({ version }: { version: string }) {
  const t = useTranslations('account.accept')
  const { busy, failure, invalid, formProps } = useForm(['terms'], async () => {
    const { code } = await callApi('/account/accept-terms', { termsAccepted: true, version })
    return code ?? goTo('/continuar')
  })
  return (
    <Step title={t('title')}>
      <p>{t('body')}</p>
      <div>
        <h2 className="text-(length:--text-title)">{t('changes')}</h2>
        <ul className="mt-2 grid list-disc gap-2 pl-5">
          {(t.raw('changesList') as string[]).map((change) => (
            <li key={change}>{change}</li>
          ))}
        </ul>
      </div>
      <form className="grid gap-5" {...formProps}>
        <TermsField invalid={invalid} />
        <Failure code={failure} />
        <Button type="submit" variant="primary" busy={busy}>
          {busy ? t('busy') : t('submit')}
        </Button>
      </form>
    </Step>
  )
}
