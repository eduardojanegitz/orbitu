'use client'

import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { callApi } from '@/ui/client-api'
import { useToast } from '@/ui/feedback'
import type { OwnVote } from '../own-votes'
import type { VoteInput } from '../rules'

export type OwnVotesProps = {
  orbitId: string
  /** Nome da outra pessoa ou, enquanto o convite não foi aceito, o apelido dado a ela. */
  other: string
  active: boolean
  votes: OwnVote[]
}

/** A lista na tela e a troca de um voto. A lista só muda depois que o servidor confirma. */
export function useOwnVotes({ orbitId, other, active, votes }: OwnVotesProps) {
  const t = useTranslations('discover')
  const toast = useToast()
  const router = useRouter()
  const [saving, setSaving] = useState<readonly string[]>([])
  const [source, setSource] = useState(votes)
  const [list, setList] = useState(votes)
  if (source !== votes) {
    setSource(votes)
    setList(votes)
  }

  // Ao chegar pelo botão voltar ou reabrir a aba, a lista na memória pode estar velha.
  useEffect(() => {
    const refresh = () => document.visibilityState === 'visible' && router.refresh()
    refresh()
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [router])

  const change = async (vote: OwnVote, value: VoteInput['value'], endMatch = false) => {
    setSaving((ids) => [...ids, vote.id])
    const { code, data } = await callApi(`/orbits/${orbitId}/votes`, {
      itemId: vote.id,
      value,
      endMatch,
    })
    setSaving((ids) => ids.filter((id) => id !== vote.id))
    if (code) return code
    const matched = !!data.match
    setList((held) =>
      held.map((each) => (each.id === vote.id ? { ...each, value, matched } : each)),
    )
    if (matched && active) toast(t('match', { title: vote.title, name: other }))
    else if (matched) {
      // O convite foi aceito com esta tela aberta.
      toast(t('matchNow', { title: vote.title }))
      router.refresh()
    }
  }

  return { list, saving, change, refresh: router.refresh, toast }
}
