'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { Button } from '@/ui/button'
import { callApi } from '@/ui/client-api'
import { Failure } from '@/ui/failure'
import { RadioGroup, TextField } from '@/ui/fields'
import { Step } from '@/ui/step'
import { useForm } from '@/ui/use-form'
import { DETAILS_MAX, REPORT_REASONS, reportSchema } from '../rules'
import { BlockButton } from './orbit-actions'

type ReportFormProps = {
  name: string
  /** Base da API: a órbita dividida ou o convite recebido. */
  path: string
  back: string
}

const fields = {
  reason: reportSchema.shape.reason,
  details: reportSchema.shape.details.unwrap(),
}

export function ReportForm({ name, path, back }: ReportFormProps) {
  const t = useTranslations('orbits.report')
  const [sent, setSent] = useState(false)
  const { busy, failure, invalid, formProps } = useForm(fields, async (values) => {
    const { code } = await callApi(`${path}/report`, values)
    if (!code) setSent(true)
    return code
  })
  const leave = (
    <Link className="py-3" href={back}>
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
