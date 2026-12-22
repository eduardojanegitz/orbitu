'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { z } from 'zod'
import { Button } from '@/ui/button'
import { callApi, goTo, tokenInAddress } from '@/ui/client-api'
import { Failure } from '@/ui/failure'
import { Checkbox } from '@/ui/fields'
import { Step } from '@/ui/step'
import { useForm } from '@/ui/use-form'

/** Baixar e excluir sem entrar, para quem pediu os dados e não tem acesso à conta. */
export function DataLinkPanel() {
  const t = useTranslations('account.dataLink')
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string>()
  const [done, setDone] = useState(false)

  const download = async () => {
    setBusy(true)
    setDone(false)
    const { code, data } = await callApi('/data-link/export', { token: tokenInAddress() })
    setFailure(code)
    setBusy(false)
    if (code) return
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
    )
    const link = document.createElement('a')
    link.href = url
    link.download = `orbitu-meus-dados-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
    setDone(true)
  }
  const removal = useForm({ sure: z.literal('on') }, async () => {
    const { code } = await callApi('/data-link/delete', { token: tokenInAddress() })
    return code ?? goTo('/conta-excluida')
  })

  return (
    <Step title={t('title')}>
      <p>{t('body')}</p>
      <Failure code={failure === 'INVALID_INPUT' ? 'LINK_EXPIRED' : failure} />
      <Button variant="primary" className="justify-self-start" busy={busy} onClick={download}>
        {busy ? t('downloading') : t('download')}
      </Button>
      <p role="status" className="empty:hidden">
        {done && t('downloaded')}
      </p>
      <form className="grid gap-5 border-t-3 border-line pt-6" {...removal.formProps}>
        <h2 className="text-(length:--text-title)">{t('deleteTitle')}</h2>
        <p>{t('deleteBody')}</p>
        <Checkbox name="sure" error={removal.invalid.includes('sure') ? t('sureError') : undefined}>
          {t('sure')}
        </Checkbox>
        <Failure code={removal.failure === 'INVALID_INPUT' ? 'LINK_EXPIRED' : removal.failure} />
        <Button type="submit" variant="danger" className="justify-self-start" busy={removal.busy}>
          {removal.busy ? t('deleting') : t('delete')}
        </Button>
      </form>
    </Step>
  )
}
