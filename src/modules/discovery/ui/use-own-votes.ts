'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { callApi } from '@/ui/client-api'
import { useToast } from '@/ui/feedback'
import type { OwnVote } from '../own-votes'
import type { VoteInput } from '../rules'
import { useRefreshOnReturn } from './refresh-on-return'
import { useCelebration } from './use-celebration'

/** O que o aviso na tela já disse que este voto desfaz. */
type Seen = Pick<VoteInput, 'endMatch' | 'endPlan'>

export type OwnVotesProps = {
  orbitId: string
  /** Nome da outra pessoa ou, enquanto o convite não foi aceito, o apelido dado a ela. */
  other: string
  active: boolean
  hideSpoilers: boolean
  votes: OwnVote[]
}

/** A lista na tela e a troca de um voto. A lista só muda depois que o servidor confirma. */
export function useOwnVotes({ orbitId, other, active, hideSpoilers, votes }: OwnVotesProps) {
  const toast = useToast()
  const { celebrate, celebration } = useCelebration({ orbitId, other })
  const router = useRouter()
  const [saving, setSaving] = useState<readonly string[]>([])
  const [source, setSource] = useState(votes)
  const [list, setList] = useState(votes)
  if (source !== votes) {
    setSource(votes)
    setList(votes)
  }

  useRefreshOnReturn()

  const change = async (vote: OwnVote, value: VoteInput['value'], seen: Seen = {}) => {
    setSaving((ids) => [...ids, vote.id])
    const { code, data } = await callApi(`/orbits/${orbitId}/votes`, {
      itemId: vote.id,
      value,
      ...seen,
    })
    setSaving((ids) => ids.filter((id) => id !== vote.id))
    if (code) return code
    const matched = !!data.match
    setList((held) =>
      held.map((each) =>
        each.id === vote.id ? { ...each, value, matched, planned: matched && each.planned } : each,
      ),
    )
    if (!matched) return
    // Depois que a lista mudar e o foco achar a nova linha, para onde ele volta ao fechar.
    requestAnimationFrame(() => celebrate({ ...vote, hidden: hideSpoilers }))
    // O convite foi aceito com esta tela aberta.
    if (!active) router.refresh()
  }

  return { list, saving, change, celebration, refresh: router.refresh, toast }
}
