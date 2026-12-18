'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { Button } from '@/ui/button'
import { Failure } from '@/ui/failure'
import { Dialog } from '@/ui/feedback'
import { CompletedIcon, VoteLikeIcon, VoteMaybeIcon, VoteNoIcon } from '@/ui/icons'
import type { OwnVote } from '../own-votes'
import { VOTE_VALUES, type VoteInput } from '../rules'
import { useOwnVotes, type OwnVotesProps } from './use-own-votes'
import { ItemRow } from './item-row'

const ICONS = { LIKE: VoteLikeIcon, DISLIKE: VoteNoIcon, MAYBE: VoteMaybeIcon }

export function VoteList(props: OwnVotesProps) {
  const t = useTranslations('discover')
  const { list, saving, change, celebration, refresh, toast } = useOwnVotes(props)
  const [editing, setEditing] = useState<OwnVote>()
  const [failure, setFailure] = useState<string>()
  const busy = !!editing && saving.includes(editing.id)
  const close = () => {
    setEditing(undefined)
    setFailure(undefined)
  }

  const choose = async (vote: OwnVote, value: VoteInput['value']) => {
    setFailure(undefined)
    // Só confirma o fim do match quem leu o aviso, que aparece junto com estas opções.
    const code = await change(vote, value, {
      endMatch: vote.matched,
      endPlan: vote.planned,
    })
    // O match ou o plano nasceu com a janela aberta: mostra o aviso e espera nova escolha.
    if (code === 'MATCH_WOULD_END' || code === 'PLAN_WOULD_END') {
      const planned = code === 'PLAN_WOULD_END'
      setEditing({ ...vote, value: 'LIKE', matched: true, planned })
      return refresh()
    }
    if (code) return setFailure(code)
    close()
    if (value !== 'LIKE') toast(t('votes.changed', { title: vote.title }))
  }

  return (
    <>
      <ul>
        {list.map((vote) => {
          const Icon = vote.matched ? CompletedIcon : ICONS[vote.value]
          return (
            <ItemRow key={vote.id} item={vote} hideSpoilers={props.hideSpoilers}>
              <span className="status mr-auto">
                <Icon />
                {vote.matched ? t('votes.matched') : t(`votes.values.${vote.value}`)}
              </span>
              <Button
                aria-label={t('votes.changeOf', { title: vote.title })}
                onClick={() => setEditing(vote)}
              >
                {t('votes.change')}
              </Button>
            </ItemRow>
          )
        })}
      </ul>
      <Dialog
        open={!!editing}
        title={t('votes.title')}
        onClose={close}
        actions={
          editing && (
            <>
              <Button autoFocus onClick={close}>
                {t('votes.keep')}
              </Button>
              {VOTE_VALUES.filter((value) => value !== editing.value).map((value) => (
                <Button
                  key={value}
                  variant={editing.matched ? 'danger' : 'default'}
                  busy={busy}
                  onClick={() => choose(editing, value)}
                >
                  {t(`votes.to.${value}`)}
                </Button>
              ))}
            </>
          )
        }
      >
        {editing && (
          <div className="grid gap-3">
            <p>
              <b lang={editing.titleLanguage ?? undefined}>{editing.title}</b>
              <br />
              {t('votes.current', { vote: t(`votes.values.${editing.value}`) })}
            </p>
            {/* Sempre presente, para o leitor de tela anunciar o aviso que chega depois. */}
            <div className="grid gap-3" aria-live="polite">
              {editing.matched && <p>{t('votes.ends', { name: props.other })}</p>}
              {editing.planned && <p>{t('votes.endsPlan')}</p>}
            </div>
            <Failure code={failure} />
          </div>
        )}
      </Dialog>
      {celebration}
    </>
  )
}
