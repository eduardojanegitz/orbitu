'use client'

import Link from 'next/link'
import { useFormatter, useTranslations } from 'next-intl'
import { useState } from 'react'
import { useTimeZone } from '@/modules/planning/ui/plan-time'
import { Button } from '@/ui/button'
import { callApi } from '@/ui/client-api'
import { Failure } from '@/ui/failure'
import { Checkbox, RadioGroup, TextField } from '@/ui/fields'
import { Step } from '@/ui/step'
import { useForm } from '@/ui/use-form'
import { DETAILS_MAX, EXCERPTS_MAX, REPORT_REASONS, reportSchema } from '../rules'
import { BlockButton } from './orbit-actions'
import { buttonClass } from '@/ui/button'

type ReportFormProps = {
  name: string
  /** Base da API: a órbita dividida ou o convite recebido. */
  path: string
  back: string
  /** Mensagens e textos dos universos da órbita que podem acompanhar a denúncia. */
  messages?: { id: string; kind: 'MESSAGE' | 'UNIVERSE' | 'ITEM'; text: string; sentAt: Date }[]
  /** A que levou até aqui, já marcada. */
  chosen?: string
}

const fields = {
  reason: reportSchema.shape.reason,
  details: reportSchema.shape.details.unwrap(),
}

export function ReportForm({ name, path, back, messages = [], chosen }: ReportFormProps) {
  const t = useTranslations('orbits.report')
  const format = useFormatter()
  const timeZone = useTimeZone() ?? undefined
  const [sent, setSent] = useState(false)
  const [picked, setPicked] = useState(() =>
    messages.flatMap(({ id }) => (id === chosen ? id : [])),
  )
  const { busy, failure, invalid, formProps } = useForm(fields, async (values) => {
    const { code } = await callApi(`${path}/report`, { ...values, messages: picked })
    if (!code) setSent(true)
    return code
  })
  const leave = (
    <Link className={buttonClass()} href={back}>
      {t('cancel')}
    </Link>
  )
  if (sent)
    return (
      <Step key="sent" focus title={t('doneTitle')}>
        <p>{t('done', { name })}</p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <BlockButton name={name} path={`${path}/block`} />
          {leave}
        </div>
      </Step>
    )
  return (
    <Step title={t('title')}>
      <form className="grid max-w-md gap-6" {...formProps}>
        <RadioGroup
          name="reason"
          label={t('reason')}
          options={REPORT_REASONS.map((value) => ({ value, label: t(`reasons.${value}`) }))}
          error={invalid.includes('reason') ? t('reasonError') : undefined}
        />
        <TextField
          multiline
          name="details"
          label={t('details')}
          hint={t('detailsHint', { max: DETAILS_MAX })}
          error={invalid.includes('details') ? t('detailsError', { max: DETAILS_MAX }) : undefined}
        />
        {messages.length > 0 && (
          <fieldset>
            <legend className="mb-1 font-bold">{t('messages', { name })}</legend>
            <p className="hint">{t('messagesHint', { max: EXCERPTS_MAX })}</p>
            <div className="excerpts">
              {messages.map(({ id, kind, text, sentAt }) => (
                <Checkbox
                  key={id}
                  checked={picked.includes(id)}
                  disabled={!picked.includes(id) && picked.length >= EXCERPTS_MAX}
                  onChange={({ target }) =>
                    setPicked((last) =>
                      target.checked ? [...last, id] : last.filter((each) => each !== id),
                    )
                  }
                >
                  <span className="excerpt">{text}</span>
                  <span className="text-(length:--text-sm) text-muted">
                    {t('from', { kind })}{' '}
                    {format.dateTime(sentAt, { dateStyle: 'short', timeStyle: 'short', timeZone })}
                  </span>
                </Checkbox>
              ))}
            </div>
          </fieldset>
        )}
        <Failure code={failure} />
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Button type="submit" variant="primary" busy={busy}>
            {busy ? t('busy') : t('submit')}
          </Button>
          {leave}
        </div>
      </form>
    </Step>
  )
}
