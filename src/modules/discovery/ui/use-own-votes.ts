'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { canSpoil } from '@/modules/catalog/present'
import type { AchievementKey } from '@/modules/planet/rules'
import { callApi } from '@/ui/client-api'
import { useToast } from '@/ui/feedback'
import type { OwnVote } from '../own-votes'
import type { VoteInput } from '../rules'
import { useRefreshOnReturn } from './refresh-on-return'
import { useCelebration } from './use-celebration'

/** O que o aviso na tela já disse que este voto desfaz. */
type Seen = Pick<VoteInput, 'endMatch' | 'endPlan'>

/** O que o servidor já confirmou nesta tela, por item. */
type Saved = Record<string, Pick<OwnVote, 'value' | 'matched'>>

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
  const [saved, setSaved] = useState<Saved>({})
  // Uma atualização pode ter saído do servidor antes do voto e chegar depois dele. O voto confirmado
  // vale até a lista do servidor alcançar a mudança.
  if (source !== votes) {
    setSource(votes)
    setSaved((held) =>
      Object.fromEntries(
        votes.flatMap(({ id, value }) => {
          const own = held[id]
          return own && own.value !== value ? [[id, own]] : []
        }),
      ),
    )
  }
  const list = votes.map((vote) => {
    const own = saved[vote.id]
    return own ? { ...vote, ...own, planned: own.matched && vote.planned } : vote
  })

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
    setSaved((held) => ({ ...held, [vote.id]: { value, matched } }))
    const earned = data.earned as AchievementKey[]
    if (!matched) return celebrate(null, earned)
    // Depois que a lista mudar e o foco achar a nova linha, para onde ele volta ao fechar.
    requestAnimationFrame(() =>
      celebrate({ ...vote, hidden: hideSpoilers && canSpoil(vote.form) }, earned),
    )
    // O convite foi aceito com esta tela aberta.
    if (!active) router.refresh()
  }

  return { list, saving, change, celebration, refresh: router.refresh, toast }
}
