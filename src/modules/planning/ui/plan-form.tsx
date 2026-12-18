'use client'

import { useTranslations } from 'next-intl'
import { Button } from '@/ui/button'
import { Failure } from '@/ui/failure'
import { TextField } from '@/ui/fields'
import { useForm } from '@/ui/use-form'
import { planFields } from '../rules'
import { toWall } from '../time'
import { useTimeZone, useZoneName } from './plan-time'

type PlanFormProps = {
  startsAt?: Date
  onSave: (values: { date: string; time: string; timeZone: string }) => Promise<string | undefined>
  onCancel: () => void
}

/** Só abre por um toque: aqui o fuso do aparelho já é conhecido. */
export function PlanForm({ startsAt, onSave, onCancel }: PlanFormProps) {
  const t = useTranslations('planning')
  const timeZone = useTimeZone() ?? 'America/Sao_Paulo'
  const { busy, failure, invalid, formProps } = useForm(planFields, (values) =>
    onSave({ ...values, timeZone }),
  )
  const initial = startsAt && toWall(startsAt, timeZone)
  const zone = useZoneName(startsAt ?? new Date())
  return (
    <form className="grid max-w-md gap-5" {...formProps}>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          autoFocus
          type="date"
          name="date"
          label={t('form.date')}
          min={toWall(new Date(), timeZone).date}
          defaultValue={initial?.date}
          error={invalid.includes('date') ? t('form.dateError') : undefined}
        />
        <TextField
          type="time"
          name="time"
          label={t('form.time')}
          defaultValue={initial?.time}
          error={invalid.includes('time') ? t('form.timeError') : undefined}
        />
      </div>
      <p>{t('form.zone', { zone })}</p>
      <Failure code={failure} />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="primary" busy={busy}>
          {busy ? t('form.busy') : t('form.submit')}
        </Button>
        <Button onClick={onCancel}>{t('form.cancel')}</Button>
      </div>
    </form>
  )
}
