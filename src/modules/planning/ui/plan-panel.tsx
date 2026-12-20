'use client'

import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'
import type { MatchDetail } from '@/modules/discovery/matches'
import { useRefreshOnReturn } from '@/modules/discovery/ui/refresh-on-return'
import type { AchievementKey } from '@/modules/planet/rules'
import { useMoments } from '@/modules/planet/ui/moments'
import { Button } from '@/ui/button'
import { callApi } from '@/ui/client-api'
import { Status } from '@/ui/content'
import { Failure } from '@/ui/failure'
import { Dialog } from '@/ui/feedback'
import { PlanForm } from './plan-form'
import { PlanTime } from './plan-time'

type PlanPanelProps = {
  orbitId: string
  /** Nome da outra pessoa. */
  other: string
  match: Pick<MatchDetail, 'id' | 'active' | 'experience' | 'plan'>
  /** O horário marcado já passou, pelo relógio do servidor. */
  past: boolean
  /** Este ambiente tem lembretes. */
  reminders: boolean
  /** Chegou para marcar: o formulário já vem aberto, se ainda não há plano. */
  startOpen?: boolean
}

type Seen = { revision: string | null; outdated?: boolean }

/** O plano da dupla. A tela só muda com a resposta do servidor, que é de quem salvou por último. */
export function PlanPanel({ orbitId, other, match, past, reminders, startOpen }: PlanPanelProps) {
  const t = useTranslations('planning')
  const router = useRouter()
  const title = useRef<HTMLHeadingElement>(null)
  const dropped = useRef(false)
  // O plano que a pessoa tinha diante de si ao abrir o formulário ou a confirmação. A tela pode se
  // atualizar por baixo, e salvar com a versão nova apagaria a mudança da outra pessoa sem aviso.
  const [editing, setEditing] = useState<Seen | undefined>(
    startOpen && match.experience === 'PENDING' ? { revision: null } : undefined,
  )
  const [dropping, setDropping] = useState<Seen>()
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string>()
  const { plan, active, experience } = match
  const completed = experience === 'COMPLETED'
  const showMoments = useMoments()
  useRefreshOnReturn()

  const focusTitle = () => title.current?.focus({ preventScroll: true })
  const send = async (path: string, body: object) => {
    setBusy(true)
    const { code, data } = await callApi(`/orbits/${orbitId}/${path}`, {
      itemId: match.id,
      ...body,
    })
    setBusy(false)
    // Em conflito também: a pessoa precisa ver como ficou antes de decidir de novo.
    router.refresh()
    if (code) return code
    // O botão tocado dá lugar a outros. Sem aviso flutuante: ele cobriria estes botões, e o novo
    // estado já aparece logo abaixo do título, em uma área que o leitor de tela anuncia.
    focusTitle()
    showMoments((data.earned ?? []) as AchievementKey[])
  }
  const act = async (...args: Parameters<typeof send>) => setFailure(await send(...args))
  const now = { revision: plan?.revision ?? null }
  if (editing?.outdated && editing.revision !== now.revision) setEditing(now)
  const edit = () => {
    setFailure(undefined)
    setEditing(now)
  }
  const stop = () => {
    setEditing(undefined)
    focusTitle()
  }
  const complete = () => act('experience', { completed: !completed })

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
        {plan?.remind && reminders && !past && <p>{t('reminder')}</p>}
        {active && (
          <p>
            {completed
              ? t('completed')
              : plan
                ? t(past ? 'past' : 'shared', { name: other })
                : t('none')}
          </p>
        )}
      </div>
      {active && editing && !completed ? (
        <PlanForm
          startsAt={plan?.startsAt}
          remind={reminders ? (plan?.remind ?? true) : undefined}
          onCancel={stop}
          onSave={async (values) => {
            const code = await send('plan', {
              ...values,
              revision: editing.revision,
            })
            if (!code) setEditing(undefined)
            // Avisada, a pessoa vê o plano novo acima do formulário, e salvar de novo vale sobre ele.
            if (code === 'PLAN_CHANGED') setEditing({ ...editing, outdated: true })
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
            {plan && <Button onClick={() => setDropping(now)}>{t('drop.open')}</Button>}
          </div>
        )
      )}
      <Failure code={failure} />
      <Dialog
        open={!!dropping}
        title={t('drop.title')}
        onClose={() => {
          setDropping(undefined)
          // Desmarcado, o botão que abriu a janela sai da tela. Com ela aberta, o foco não passa.
          if (dropped.current) focusTitle()
          dropped.current = false
        }}
        actions={
          <>
            <Button autoFocus onClick={() => setDropping(undefined)}>
              {t('drop.keep')}
            </Button>
            <Button
              variant="danger"
              busy={busy}
              onClick={async () => {
                if (!dropping?.revision) return setDropping(undefined)
                const code = await send('cancel-plan', dropping)
                setFailure(code)
                dropped.current = !code
                setDropping(undefined)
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
