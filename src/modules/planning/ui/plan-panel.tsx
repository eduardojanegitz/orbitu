'use client'

import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'
import type { MatchDetail } from '@/modules/discovery/matches'
import { useRefreshOnReturn } from '@/modules/discovery/ui/refresh-on-return'
import { Button } from '@/ui/button'
import { callApi } from '@/ui/client-api'
import { Status } from '@/ui/content'
import { Failure } from '@/ui/failure'
import { Dialog, useToast } from '@/ui/feedback'
import { PlanForm } from './plan-form'
import { PlanTime } from './plan-time'

type PlanPanelProps = {
  orbitId: string
  /** Nome da outra pessoa. */
  other: string
  match: Pick<MatchDetail, 'id' | 'active' | 'experience' | 'plan'>
  /** O horário marcado já passou, pelo relógio do servidor. */
  past: boolean
}

/** O plano da dupla. A tela só muda com a resposta do servidor, que é de quem salvou por último. */
export function PlanPanel({ orbitId, other, match, past }: PlanPanelProps) {
  const t = useTranslations('planning')
  const router = useRouter()
  const toast = useToast()
  const title = useRef<HTMLHeadingElement>(null)
  const [editing, setEditing] = useState(false)
  const [dropping, setDropping] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string>()
  const { plan, active, experience } = match
  const completed = experience === 'COMPLETED'
  useRefreshOnReturn()

  const send = async (path: string, body: object, done: string) => {
    setBusy(true)
    const { code } = await callApi(`/orbits/${orbitId}/${path}`, { itemId: match.id, ...body })
    setBusy(false)
    // Em conflito também: a pessoa precisa ver como ficou antes de decidir de novo.
    router.refresh()
    if (code) return code
    toast(done)
    // O botão tocado dá lugar a outros, e a janela aberta se fecha antes.
    requestAnimationFrame(() => title.current?.focus({ preventScroll: true }))
  }
  const act = async (...args: Parameters<typeof send>) => setFailure(await send(...args))
  const edit = () => {
    setFailure(undefined)
    setEditing(true)
  }
  const stop = () => {
    setEditing(false)
    title.current?.focus({ preventScroll: true })
  }
  const complete = () =>
    act('experience', { completed: !completed }, t(completed ? 'undone' : 'completed.done'))

  return (
    <section className="grid gap-4">
      <h2 ref={title} tabIndex={-1} className="text-(length:--text-title) outline-none">
        {t(active && !completed ? 'title' : 'titleOver')}
      </h2>
      <div className="grid gap-2" aria-live="polite">
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {completed && <Status state="completed" label={t('states.COMPLETED')} />}
          {!active && <Status state="inactive" label={t('states.inactive')} />}
          {active && experience === 'PENDING' && (
            <Status state="pending" label={t('states.PENDING')} />
          )}
          {plan && <Status state="planned" label={t('states.PLANNED')} />}
        </div>
        {plan && (
          <p className="text-(length:--text-lg) font-bold">
            <PlanTime startsAt={plan.startsAt} zone />
          </p>
        )}
        {active && (
          <p>
            {completed
              ? t('completed.body')
              : plan
                ? t(past ? 'past' : 'shared', { name: other })
                : t('none')}
          </p>
        )}
      </div>
      {active && editing && !completed ? (
        <PlanForm
          startsAt={plan?.startsAt}
          onCancel={stop}
          onSave={async (values) => {
            const code = await send(
              'plan',
              { ...values, revision: plan?.revision ?? null },
              t('saved'),
            )
            if (!code) setEditing(false)
            return code
          }}
        />
      ) : (
        active && (
          <div className="flex flex-wrap gap-3">
            {!completed && !past && (
              <Button variant={plan ? 'default' : 'primary'} onClick={edit}>
                {t(plan ? 'change' : 'open')}
              </Button>
            )}
            <Button
              variant={past && !completed ? 'primary' : 'default'}
              busy={busy}
              onClick={complete}
            >
              {t(completed ? 'undo' : 'complete')}
            </Button>
            {!completed && past && <Button onClick={edit}>{t('change')}</Button>}
            {plan && <Button onClick={() => setDropping(true)}>{t('drop.open')}</Button>}
          </div>
        )
      )}
      <Failure code={failure} />
      <Dialog
        open={dropping}
        title={t('drop.title')}
        onClose={() => setDropping(false)}
        actions={
          <>
            <Button autoFocus onClick={() => setDropping(false)}>
              {t('drop.keep')}
            </Button>
            <Button
              variant="danger"
              busy={busy}
              onClick={async () => {
                if (plan) await act('cancel-plan', { revision: plan.revision }, t('drop.done'))
                setDropping(false)
              }}
            >
              {t('drop.confirm')}
            </Button>
          </>
        }
      >
        <p>{t('drop.body', { name: other })}</p>
      </Dialog>
    </section>
  )
}
