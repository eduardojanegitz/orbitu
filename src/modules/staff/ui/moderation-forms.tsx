'use client'

import { useFormatter, useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { z } from 'zod'
import { Button } from '@/ui/button'
import { callApi } from '@/ui/client-api'
import { Failure } from '@/ui/failure'
import { useToast } from '@/ui/feedback'
import { SelectField, TextField } from '@/ui/fields'
import { useForm } from '@/ui/use-form'
import { REASON_MAX, RESOLUTIONS } from '../rules'

const reason = z.string().trim().min(10).max(REASON_MAX)

/** Todo passo da moderação pede um motivo, que vai para o registro com o nome de quem agiu. */
function ReasonField({ wrong }: { wrong: boolean }) {
  const t = useTranslations('staff')
  return (
    <TextField
      name="reason"
      multiline
      maxLength={REASON_MAX}
      label={t('reason.label')}
      hint={t('reason.hint')}
      error={wrong ? t('people.invalidReason') : undefined}
    />
  )
}

/** Uma ação com motivo: encerrar órbita, sessões, suspender, desfazer bloqueio. */
export function ReasonAction({
  path,
  body = {},
  action,
  done,
  danger = false,
}: {
  path: string
  body?: Record<string, unknown>
  action: string
  done: string
  danger?: boolean
}) {
  const toast = useToast()
  const router = useRouter()
  const { busy, failure, invalid, formProps } = useForm({ reason }, async (values) => {
    const { code } = await callApi(path, { ...body, reason: values.reason })
    if (code) return code
    toast(done)
    router.refresh()
  })
  return (
    <form className="grid max-w-md gap-4" {...formProps}>
      <ReasonField wrong={invalid.includes('reason')} />
      <Failure code={failure} />
      <Button type="submit" variant={danger ? 'danger' : 'primary'} busy={busy}>
        {action}
      </Button>
    </form>
  )
}

export function ResolveForm({ path }: { path: string }) {
  const t = useTranslations('staff')
  const toast = useToast()
  const router = useRouter()
  const { busy, failure, invalid, formProps } = useForm(
    { resolution: z.enum(RESOLUTIONS), reason },
    async (values) => {
      const { code } = await callApi(path, values)
      if (code) return code
      toast(t('report.resolve.done'))
      router.refresh()
    },
  )
  return (
    <form className="grid max-w-md gap-4" {...formProps}>
      <SelectField name="resolution" label={t('report.resolve.decision')} defaultValue="NO_ACTION">
        {RESOLUTIONS.map((resolution) => (
          <option key={resolution} value={resolution}>
            {t(`resolutions.${resolution}`)}
          </option>
        ))}
      </SelectField>
      <ReasonField wrong={invalid.includes('reason')} />
      <Failure code={failure} />
      <Button type="submit" variant="primary" busy={busy}>
        {t('report.resolve.action')}
      </Button>
    </form>
  )
}

type Excerpt = { kind: 'MESSAGE' | 'UNIVERSE' | 'ITEM'; text: string; sentAt: string }

/** Os trechos chegam só na resposta do pedido com motivo; não ficam na página nem em cache. */
export function ExcerptReader({ path }: { path: string }) {
  const t = useTranslations('staff')
  const format = useFormatter()
  const [excerpts, setExcerpts] = useState<Excerpt[]>()
  const { busy, failure, invalid, formProps } = useForm({ reason }, async (values) => {
    const { code, data } = await callApi(path, values)
    if (code) return code
    setExcerpts(data.excerpts as Excerpt[])
  })
  return (
    <div className="grid gap-5">
      <form className="grid max-w-md gap-4" {...formProps}>
        <ReasonField wrong={invalid.includes('reason')} />
        <Failure code={failure} />
        <Button type="submit" busy={busy}>
          {t('report.excerpts.read')}
        </Button>
      </form>
      {excerpts &&
        (excerpts.length ? (
          <ol className="grid list-none gap-3 border-l-3 border-line p-0 pl-4" tabIndex={-1}>
            {excerpts.map((excerpt, index) => (
              <li key={index} className="grid gap-1">
                <span className="text-muted">
                  {t('report.excerpts.from', { kind: excerpt.kind })}{' '}
                  {format.dateTime(new Date(excerpt.sentAt), {
                    dateStyle: 'short',
                    timeStyle: 'short',
                  })}
                </span>
                <p className="min-w-0 break-words whitespace-pre-wrap">{excerpt.text}</p>
              </li>
            ))}
          </ol>
        ) : (
          <p>{t('report.excerpts.none')}</p>
        ))}
    </div>
  )
}

export function FindAccount() {
  const t = useTranslations('staff')
  const router = useRouter()
  const { busy, failure, invalid, formProps } = useForm(
    { email: z.string().trim().pipe(z.email()) },
    async (values) => {
      const { code, data } = await callApi('/admin/accounts/find', values)
      if (code) return code
      router.push(`/admin/contas/${String(data.id)}`)
    },
  )
  return (
    <form className="grid max-w-md gap-4" {...formProps}>
      <TextField
        name="email"
        type="email"
        autoComplete="off"
        label={t('accounts.email')}
        error={invalid.includes('email') ? t('people.invalidEmail') : undefined}
      />
      <Failure code={failure} />
      <Button type="submit" variant="primary" busy={busy}>
        {t('accounts.find')}
      </Button>
    </form>
  )
}
