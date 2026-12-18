'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState } from 'react'
import { Button, buttonClass } from '@/ui/button'
import { Failure } from '@/ui/failure'
import type { OwnVote } from '../own-votes'
import type { VoteInput } from '../rules'
import { useOwnVotes, type OwnVotesProps } from './use-own-votes'
import { ItemRow } from './item-row'

export function MaybeList({ path, ...props }: OwnVotesProps & { path: string }) {
  const t = useTranslations('discover')
  const { list, saving, change, celebration, refresh, toast } = useOwnVotes(props)
  const [failure, setFailure] = useState<string>()
  const root = useRef<HTMLDivElement>(null)
  const decided = useRef<number>(undefined)
  const maybes = list.filter(({ value }) => value === 'MAYBE')

  // A linha decidida some com o botão em foco: o foco vai para a que ocupou o lugar dela.
  useEffect(() => {
    if (decided.current === undefined) return
    const rows = root.current!.querySelectorAll<HTMLElement>('li')
    const next = rows[Math.min(decided.current, rows.length - 1)] ?? root.current
    decided.current = undefined
    if (document.activeElement === document.body) next!.focus({ preventScroll: rows.length > 0 })
  }, [maybes.length])

  const decide = async (vote: OwnVote, value: VoteInput['value']) => {
    if (saving.includes(vote.id)) return
    setFailure(undefined)
    decided.current = maybes.indexOf(vote)
    const code = await change(vote, value)
    if (!code) return
    decided.current = undefined
    // Curtido em outro aparelho, e já é um match: daqui ele não se desfaz.
    if (code !== 'MATCH_WOULD_END') return setFailure(code)
    toast(t('kept', { title: vote.title }))
    refresh()
  }

  return (
    <div ref={root} tabIndex={-1} className="grid gap-4 outline-none">
      <Failure code={failure} />
      {maybes.length ? (
        <ul>
          {maybes.map((vote) => {
            const busy = saving.includes(vote.id)
            return (
              <ItemRow key={vote.id} item={vote} hideSpoilers={props.hideSpoilers}>
                <Button
                  busy={busy}
                  aria-label={t('maybe.no', { title: vote.title })}
                  onClick={() => decide(vote, 'DISLIKE')}
                >
                  {t('actions.DISLIKE')}
                </Button>
                <Button
                  variant="primary"
                  busy={busy}
                  aria-label={t('maybe.like', { title: vote.title })}
                  onClick={() => decide(vote, 'LIKE')}
                >
                  {t('actions.LIKE')}
                </Button>
              </ItemRow>
            )
          })}
        </ul>
      ) : (
        <>
          <p>{t('maybe.empty')}</p>
          <Link className={`${buttonClass('primary')} justify-self-start`} href={path}>
            {t('discover')}
          </Link>
        </>
      )}
      {celebration}
    </div>
  )
}
